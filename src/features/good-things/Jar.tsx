import { jarNotes } from './buildMonthly'

/** Folded-note positions, filled bottom-up (from the prototype, plus a few more for full months). */
const NOTES = [
  { x: 52, y: 160, w: 34, fill: '#F2CED6', r: -12 },
  { x: 92, y: 168, w: 34, fill: '#F6DDB0', r: 8 },
  { x: 124, y: 156, w: 32, fill: '#DCD3EE', r: -6 },
  { x: 60, y: 130, w: 34, fill: '#CDE6D8', r: 14 },
  { x: 100, y: 132, w: 34, fill: '#F2CED6', r: -9 },
  { x: 128, y: 128, w: 30, fill: '#F6E7A8', r: 7 },
  { x: 74, y: 104, w: 34, fill: '#F6E7A8', r: -4 },
  { x: 116, y: 102, w: 32, fill: '#CFE0EA', r: 10 },
  { x: 48, y: 98, w: 30, fill: '#F6DDB0', r: -10 },
  { x: 66, y: 76, w: 34, fill: '#DCD3EE', r: 6 },
  { x: 106, y: 74, w: 34, fill: '#CDE6D8', r: -7 },
  { x: 86, y: 52, w: 32, fill: '#F2CED6', r: 12 },
]

export function Jar({ count, className }: { count: number; className?: string }) {
  const n = jarNotes(count, NOTES.length)
  const label =
    n === 0
      ? 'An empty glass jar, waiting for gratitude notes'
      : 'A glass jar filled with folded gratitude notes'
  return (
    <svg viewBox="0 0 200 230" role="img" aria-label={label} className={className}>
      <rect x="58" y="8" width="84" height="26" rx="6" fill="#B06A12" />
      <path
        d="M50 40h100c10 0 16 8 16 18v138c0 14-10 24-24 24H58c-14 0-24-10-24-24V58c0-10 6-18 16-18Z"
        fill="rgba(207,224,234,.35)"
        stroke="#6E8EA3"
        strokeWidth="2.5"
      />
      {NOTES.slice(0, n).map((p, i) => (
        <rect
          key={i}
          x={p.x}
          y={p.y}
          width={p.w}
          height="22"
          rx="3"
          fill={p.fill}
          transform={`rotate(${p.r} ${p.x + p.w / 2} ${p.y + 11})`}
        />
      ))}
      <path d="M58 60v120" stroke="rgba(255,255,255,.7)" strokeWidth="5" strokeLinecap="round" />
    </svg>
  )
}
