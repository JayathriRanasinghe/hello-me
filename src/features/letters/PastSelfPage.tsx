import { useId, useState } from 'react'
import { letterRepo, type Letter } from '@/data'
import { today } from '@/lib/dates'
import { newId } from '@/lib/ids'
import { pastLetters } from './letters'
import { Overlay, primaryButton, ruledText, secondaryButton } from './Overlay'

type Editing = { letter?: Letter } | null

/** Left page: letters to my past self. */
export function PastSelfPage({ letters }: { letters: Letter[] | undefined }) {
  const past = pastLetters(letters ?? [])
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [editing, setEditing] = useState<Editing>(null)
  const selectId = useId()
  const shown = past.find((l) => l.id === selectedId) ?? past[0]

  return (
    <div className="relative flex h-full flex-col gap-3.5 text-ink @max-[27rem]/page:gap-3">
      <header className="shrink-0">
        <h2 className="font-serif text-[38px] leading-tight font-semibold text-letters @max-[27rem]/page:text-[30px]">
          Letters
        </h2>
        <p className="font-serif text-lg text-muted italic">
          To my past self{shown ? ` — ${shown.title.replace(/^to /i, '')}` : ''}
        </p>
      </header>

      {letters === undefined ? (
        <p className="font-sans text-sm text-muted">Finding your letters…</p>
      ) : shown ? (
        <>
          {past.length > 1 && (
            <div className="flex shrink-0 items-center gap-2">
              <label
                htmlFor={selectId}
                className="font-sans text-[13px] text-muted @max-[27rem]/page:text-sm"
              >
                Letter
              </label>
              <select
                id={selectId}
                value={shown.id}
                onChange={(e) => setSelectedId(e.target.value)}
                className="min-h-11 w-0 min-w-0 grow rounded border border-line-strong bg-paper px-2 font-sans text-sm text-ink"
              >
                {past.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.title || 'Untitled'} (written {l.writtenOn})
                  </option>
                ))}
              </select>
            </div>
          )}
          <article aria-label={shown.title || 'Letter'} tabIndex={0} className={ruledText}>
            {shown.body}
          </article>
        </>
      ) : (
        <p className={`${ruledText} text-muted`}>
          {'What would you tell yourself, ten years ago?\nWrite to the person you were. Be kind.'}
        </p>
      )}

      <div className="flex shrink-0 flex-wrap gap-3">
        <button type="button" onClick={() => setEditing({})} className={primaryButton}>
          Write to your past self
        </button>
        {shown && (
          <button type="button" onClick={() => setEditing({ letter: shown })} className={secondaryButton}>
            Edit this letter
          </button>
        )}
      </div>

      {editing && (
        <PastLetterEditor
          letter={editing.letter}
          onDone={(id) => {
            if (id) setSelectedId(id)
            setEditing(null)
          }}
        />
      )}
    </div>
  )
}

function PastLetterEditor({ letter, onDone }: { letter?: Letter; onDone: (savedId?: string) => void }) {
  const [title, setTitle] = useState(letter?.title ?? '')
  const [body, setBody] = useState(letter?.body ?? 'Dear me,\n')
  const titleId = useId()
  const bodyId = useId()
  const year = Number(today().slice(0, 4))

  const save = () => {
    const id = letter?.id ?? newId()
    letterRepo
      .save({
        id,
        kind: 'past',
        title: title.trim() || `To me, in ${year - 5}`,
        body,
        writtenOn: letter?.writtenOn ?? today(),
        opensOn: null,
      })
      .catch((err: unknown) => console.error('Could not save the letter', err))
    onDone(id)
  }

  return (
    <Overlay title={letter ? 'Edit your letter' : 'Write to your past self'} onClose={() => onDone()}>
      <label htmlFor={titleId} className="sr-only">
        Title
      </label>
      <input
        id={titleId}
        value={title}
        maxLength={60}
        placeholder={`To me, in ${year - 5}`}
        onChange={(e) => setTitle(e.target.value)}
        className="min-h-11 w-full min-w-0 shrink-0 rounded border border-line-strong bg-transparent px-3 font-serif text-lg text-ink italic placeholder:text-muted"
      />
      <label htmlFor={bodyId} className="sr-only">
        Letter
      </label>
      <textarea
        id={bodyId}
        value={body}
        onChange={(e) => setBody(e.target.value)}
        className={`${ruledText} resize-none border-0 bg-transparent px-1 outline-none focus-visible:bg-chip/30`}
      />
      <div className="flex shrink-0 flex-wrap gap-3">
        <button type="button" onClick={save} disabled={!body.trim()} className={primaryButton}>
          Save letter
        </button>
        <button type="button" onClick={() => onDone()} className={secondaryButton}>
          Cancel
        </button>
      </div>
    </Overlay>
  )
}
