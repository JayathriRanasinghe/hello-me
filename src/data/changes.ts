/**
 * Local change feed. Repositories call `emitLocalChange()` after every write
 * they make; the sync engine subscribes with `onLocalChange` to schedule a push.
 *
 * Deliberately NOT built on Dexie hooks: writes the sync engine makes directly
 * through `db` (pulling remote changes) must not echo back as local changes.
 */
type Listener = () => void

const listeners = new Set<Listener>()

/** Subscribe to local (repository) writes. Returns an unsubscribe function. */
export function onLocalChange(listener: Listener): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

/** Called by the repositories once a write has committed. Synchronous; callers debounce if they need to. */
export function emitLocalChange(): void {
  for (const listener of [...listeners]) {
    try {
      listener()
    } catch (err) {
      // A broken subscriber must never make a save look like it failed.
      console.error('onLocalChange listener failed', err)
    }
  }
}
