const RINGS = 12

/**
 * The top binding of the notepad: a darker strip with punched holes and a row of metal rings
 * looping over the top edge. Purely decorative; drawn over the page by the shell.
 */
export function NotepadBinding({ cover = false }: { cover?: boolean }) {
  return (
    <div
      aria-hidden="true"
      className={`notepad-binding pointer-events-none absolute inset-x-0 top-0 z-40 ${cover ? 'notepad-binding-cover' : ''}`}
    >
      <div className="notepad-rings">
        {Array.from({ length: RINGS }, (_, i) => (
          <span key={i} className="notepad-ring" />
        ))}
      </div>
    </div>
  )
}
