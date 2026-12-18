/** The line-drawn sprout from the Sage cover (decorative). */
export function SproutArt({ className }: { className?: string }) {
  return (
    <svg width="300" height="300" viewBox="0 0 300 300" className={className} aria-hidden="true">
      <g fill="none" stroke="var(--color-forest)" strokeWidth="3" strokeLinejoin="round">
        <path d="M150 270C150 190 150 120 150 40" strokeLinecap="round" />
        <path d="M150 200C110 190 80 160 70 120C110 125 140 155 150 200Z" />
        <path d="M150 150C190 140 220 110 228 70C188 76 158 106 150 150Z" />
        <path d="M150 100C125 92 110 70 108 44C134 50 148 72 150 100Z" />
      </g>
      <circle cx="150" cy="34" r="9" fill="var(--color-cream)" stroke="var(--color-forest)" strokeWidth="3" />
    </svg>
  )
}
