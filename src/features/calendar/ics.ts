import type { ISODate } from '@/data/models'
import { addDays } from '@/lib/dates'
import type { SpecialDay } from './holidays'

const CRLF = '\r\n'
const encoder = new TextEncoder()

/** RFC 5545 TEXT escaping: backslash, semicolon, comma, newline. */
export function escapeText(s: string): string {
  return s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n')
}

/**
 * Folds a content line so no physical line exceeds 75 octets (UTF-8),
 * never splitting a character; continuation lines start with one space.
 */
export function foldLine(line: string): string {
  if (encoder.encode(line).length <= 75) return line
  const out: string[] = []
  let current = ''
  let size = 0
  for (const ch of line) {
    const n = encoder.encode(ch).length
    if (size + n > 75) {
      out.push(current)
      current = ' '
      size = 1
    }
    current += ch
    size += n
  }
  out.push(current)
  return out.join(CRLF)
}

const compact = (date: ISODate) => date.replace(/-/g, '')

/** '20261218T083000Z' */
export function utcStamp(d: Date): string {
  return d
    .toISOString()
    .replace(/[-:]/g, '')
    .replace(/\.\d{3}/, '')
}

function slug(s: string): string {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

export interface IcsOptions {
  /** Add an alarm at 18:00 Sri Lanka time the evening before each day. */
  reminders: boolean
  /** DTSTAMP; pass a fixed date in tests. */
  now?: Date
  calendarName?: string
}

/** 18:00 in Asia/Colombo (UTC+05:30, no DST) on the day before `date`, as UTC. */
export function eveningBeforeUtc(date: ISODate): string {
  return `${compact(addDays(date, -1))}T123000Z`
}

/** An iCalendar file of all-day events, one per day. */
export function buildIcs(days: readonly SpecialDay[], opts: IcsOptions): string {
  const stamp = utcStamp(opts.now ?? new Date())
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Hello Me//Poya days//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:${escapeText(opts.calendarName ?? 'Poya days')}`,
  ]
  for (const d of days) {
    lines.push(
      'BEGIN:VEVENT',
      `UID:${d.date}-${slug(d.name)}@hello-me`,
      `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${compact(d.date)}`,
      `DTEND;VALUE=DATE:${compact(addDays(d.date, 1))}`,
      `SUMMARY:${escapeText(d.name)}`,
    )
    if (d.note) lines.push(`DESCRIPTION:${escapeText(d.note)}`)
    lines.push('TRANSP:TRANSPARENT')
    if (opts.reminders) {
      lines.push(
        'BEGIN:VALARM',
        'ACTION:DISPLAY',
        `DESCRIPTION:${escapeText(`Tomorrow: ${d.name}`)}`,
        `TRIGGER;VALUE=DATE-TIME:${eveningBeforeUtc(d.date)}`,
        'END:VALARM',
      )
    }
    lines.push('END:VEVENT')
  }
  lines.push('END:VCALENDAR')
  return lines.map(foldLine).join(CRLF) + CRLF
}
