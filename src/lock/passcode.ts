/**
 * The passcode is never stored: only a salted PBKDF2-SHA-256 hash of it, slow enough that guessing
 * offline takes real time. The lock keeps people out of the app on this device; it does not encrypt
 * the journal (see docs/SECURITY.md).
 */

export const MIN_DIGITS = 4
export const MAX_DIGITS = 8
const ITERATIONS = 210_000

export interface StoredPasscode {
  v: 1
  salt: string
  hash: string
  iterations: number
  /** Number of digits, so the lock screen knows when the code is complete. */
  length: number
}

export function isValidPasscode(code: string): boolean {
  return new RegExp(`^\\d{${MIN_DIGITS},${MAX_DIGITS}}$`).test(code)
}

const toBase64 = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes))
const fromBase64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0))

async function derive(code: string, salt: Uint8Array, iterations: number): Promise<Uint8Array> {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(code), 'PBKDF2', false, [
    'deriveBits',
  ])
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt: salt as BufferSource, iterations },
    key,
    256,
  )
  return new Uint8Array(bits)
}

export async function hashPasscode(code: string): Promise<StoredPasscode> {
  if (!isValidPasscode(code)) throw new Error(`A passcode is ${MIN_DIGITS}–${MAX_DIGITS} digits`)
  const salt = crypto.getRandomValues(new Uint8Array(16))
  const hash = await derive(code, salt, ITERATIONS)
  return { v: 1, salt: toBase64(salt), hash: toBase64(hash), iterations: ITERATIONS, length: code.length }
}

export async function checkPasscode(code: string, stored: StoredPasscode): Promise<boolean> {
  if (code.length !== stored.length) return false
  const actual = await derive(code, fromBase64(stored.salt), stored.iterations)
  const expected = fromBase64(stored.hash)
  // Compare every byte so the time taken says nothing about where it differs.
  let diff = actual.length ^ expected.length
  for (let i = 0; i < Math.min(actual.length, expected.length); i++) diff |= actual[i] ^ expected[i]
  return diff === 0
}

/** Wait before the next try: none for the first five misses, then 30 s doubling to 15 min. */
export function lockoutMs(failures: number): number {
  if (failures < 5) return 0
  return Math.min(30_000 * 2 ** (failures - 5), 15 * 60_000)
}
