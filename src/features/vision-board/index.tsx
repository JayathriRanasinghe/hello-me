import { VISION_PAGES } from '@/lib/pageNumbers'
import { useState, type ReactNode } from 'react'
import { Navigate, useParams } from 'react-router'
import { Page, Spread } from '@/book'
import { paths } from '@/app/paths'
import { useVisionItems, visionRepo, type VisionCategory, type VisionItem } from '@/data'
import { today } from '@/lib/dates'
import { newId } from '@/lib/ids'
import { DreamEditor } from './DreamEditor'
import { DreamTile } from './DreamTile'
import { PER_PAGE, PER_SHEET, nextOrder, parseYear, sheetCount, splitBoard } from './vision'

type Editing = { kind: 'new' } | { kind: 'edit'; item: VisionItem } | null

const fail = (what: string) => (err: unknown) => console.error(what, err)

/** "/vision/:year" — the dreams pinned for a year, six to a sheet. */
export function VisionRoute() {
  const { year: param } = useParams()
  const year = parseYear(param)
  if (year === null) return <Navigate to={paths.vision(Number(today().slice(0, 4)))} replace />
  return <VisionBoard key={year} year={year} />
}

function VisionBoard({ year }: { year: number }) {
  const items = useVisionItems(year)
  const [editing, setEditing] = useState<Editing>(null)
  const [sheetWanted, setSheet] = useState(0)
  const loading = items === undefined
  const total = items?.length ?? 0
  const sheets = sheetCount(total)
  // Stay on a sheet that exists when dreams are removed (here or on another device).
  const sheet = Math.min(sheetWanted, sheets - 1)
  const { left, right } = splitBoard(items ?? [], sheet)
  const count = left.length + right.length

  const save = (category: VisionCategory, text: string) => {
    if (editing?.kind === 'edit') {
      const { updatedAt: _u, deleted: _d, ...rest } = editing.item
      visionRepo.save({ ...rest, category, text }).catch(fail('Could not save the dream'))
    } else {
      visionRepo
        .save({
          id: newId(),
          year,
          category,
          text,
          photoId: null,
          order: nextOrder(items ?? []),
          done: false,
        })
        .catch(fail('Could not pin the dream'))
      // Show the sheet the new dream lands on.
      setSheet(Math.floor(total / PER_SHEET))
    }
    setEditing(null)
  }

  const remove = () => {
    if (editing?.kind === 'edit') visionRepo.remove(editing.item.id).catch(fail('Could not remove the dream'))
    setEditing(null)
  }

  const editorFor = (page: 'left' | 'right') => {
    if (!editing) return null
    const onLeft = editing.kind === 'edit' && left.some((i) => i.id === editing.item.id)
    if ((page === 'left') !== onLeft) return null
    return (
      <DreamEditor
        key={editing.kind === 'edit' ? editing.item.id : 'new'}
        initial={editing.kind === 'edit' ? editing.item : undefined}
        onSave={save}
        onCancel={() => setEditing(null)}
        onDelete={editing.kind === 'edit' ? remove : undefined}
      />
    )
  }

  const toggleDone = (item: VisionItem) => {
    const { updatedAt: _u, deleted: _d, ...rest } = item
    visionRepo.save({ ...rest, done: !item.done }).catch(fail('Could not update the dream'))
  }

  const tiles = (list: VisionItem[], offset: number, wideIndex: number) =>
    list.map((item, i) => (
      <DreamTile
        key={item.id}
        item={item}
        index={offset + i}
        wide={list.length === PER_PAGE ? i === wideIndex : list.length === 1}
        onEdit={() => setEditing({ kind: 'edit', item })}
        onToggleDone={() => toggleDone(item)}
      />
    ))

  return (
    <Spread
      left={
        <Page number={VISION_PAGES.left} label={`Vision board, ${year}`}>
          <div className="relative flex h-full flex-col gap-5 text-ink @max-[27rem]/page:gap-1">
            <header className="shrink-0">
              <h2 className="font-serif text-[38px] leading-tight font-semibold text-vision @max-[27rem]/page:text-[30px]">
                Vision board
              </h2>
              <p className="font-serif text-lg text-muted italic">{year} — the year I…</p>
            </header>
            <Board>
              {loading ? (
                <p className="col-span-2 font-sans text-sm text-muted">Opening the board…</p>
              ) : total === 0 ? (
                <p className="col-span-2 mt-6 font-hand text-[28px] leading-[1.2] text-muted @max-[27rem]/page:mt-2 @max-[27rem]/page:text-[24px]">
                  Nothing pinned yet. What would make {year} a good year? Pin a dream on the next page.
                </p>
              ) : (
                tiles(left, 0, 0)
              )}
            </Board>
            {editorFor('left')}
          </div>
        </Page>
      }
      right={
        <Page number={VISION_PAGES.right} label={`Vision board, ${year}, continued`}>
          <div className="relative flex h-full flex-col gap-5 text-ink @max-[27rem]/page:gap-3">
            <Board className="mt-3 @max-[27rem]/page:mt-0">{tiles(right, PER_PAGE, 2)}</Board>
            {!loading && (
              <>
                <button
                  type="button"
                  onClick={() => setEditing({ kind: 'new' })}
                  className="flex h-[92px] shrink-0 cursor-pointer items-center @max-[27rem]/page:h-[72px] justify-center gap-2.5 rounded-md border-2 border-dashed border-line-strong bg-transparent font-sans text-[15px] font-semibold text-muted hover:bg-chip/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
                >
                  <svg
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    aria-hidden="true"
                  >
                    <path d="M12 5v14M5 12h14" />
                  </svg>
                  Pin a dream
                </button>
                {sheets > 1 && (
                  <nav
                    aria-label="Board sheets"
                    className="mt-auto flex items-center justify-center gap-3 font-sans text-sm text-muted"
                  >
                    <button
                      type="button"
                      onClick={() => setSheet(sheet - 1)}
                      disabled={sheet === 0}
                      aria-label="Previous dreams"
                      className={pagerButton}
                    >
                      ‹
                    </button>
                    <span aria-live="polite">
                      Dreams {sheet * PER_SHEET + 1}–{sheet * PER_SHEET + count} of {total}
                    </span>
                    <button
                      type="button"
                      onClick={() => setSheet(sheet + 1)}
                      disabled={sheet >= sheets - 1}
                      aria-label="More dreams"
                      className={pagerButton}
                    >
                      ›
                    </button>
                  </nav>
                )}
              </>
            )}
            {editorFor('right')}
          </div>
        </Page>
      }
    />
  )
}

const pagerButton =
  'grid size-11 cursor-pointer place-items-center rounded-full border border-line-strong bg-transparent text-xl leading-none text-ink hover:bg-chip/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink disabled:cursor-default disabled:opacity-35 disabled:hover:bg-transparent'

function Board({ children, className = '' }: { children: ReactNode; className?: string }) {
  // On a phone the tiles shrink, and if the page is still too short the board scrolls (padding keeps the tape and tilt
  // inside the scroll box).
  return (
    <div
      className={`grid grid-cols-2 gap-[22px] px-1 @max-[27rem]/page:min-h-0 @max-[27rem]/page:gap-4 @max-[27rem]/page:overflow-x-hidden @max-[27rem]/page:overflow-y-auto @max-[27rem]/page:px-2 @max-[27rem]/page:pt-3.5 @max-[27rem]/page:pb-2 ${className}`}
    >
      {children}
    </div>
  )
}
