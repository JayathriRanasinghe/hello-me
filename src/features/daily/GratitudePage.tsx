import { useId } from 'react'
import { Link } from 'react-router'
import { paths } from '@/app/paths'
import { isSealed, useGoodThingsBefore, useLetters, type DayPage } from '@/data'
import { longDate, today } from '@/lib/dates'
import { SyncStatus } from '@/sync'
import { goodThingFor, hardPromptFor, isHardDay } from './hardDay'
import { PromptCard } from './PromptCard'
import { promptFor } from './prompts'
import { TagEditor } from './TagEditor'
import { sameList, useDraft } from './useDraft'
import type { DaySaver } from './useDaySaver'

interface GratitudePageProps {
  page: DayPage
  saver: DaySaver
  loading: boolean
}

const handInput =
  'w-full min-w-0 border-b-[1.5px] border-dotted border-transparent bg-transparent font-hand text-[26px] leading-[1.2] text-ink outline-none placeholder:text-muted/60 focus:border-muted'

/**
 * Right page: three good things, someone to thank, the prompt, tags and the sync line.
 * On a hard day (the lowest mood) it asks less: the good things are optional, the prompt is gentler,
 * one of their own earlier good things is shown, and a letter they can open is offered.
 */
export function GratitudePage({ page, saver, loading }: GratitudePageProps) {
  const id = useId()
  const g0 = useDraft(page.grateful[0], saver.isBusy)
  const g1 = useDraft(page.grateful[1], saver.isBusy)
  const g2 = useDraft(page.grateful[2], saver.isBusy)
  const thank = useDraft(page.thankYou, saver.isBusy)
  const answer = useDraft(page.answer, saver.isBusy)
  const tags = useDraft(page.tags, saver.isBusy, sameList)
  const grateful = [g0, g1, g2]
  const hard = isHardDay(page.mood)
  const prompt = page.prompt || (hard ? hardPromptFor(page.date) : promptFor(page.date))
  const memory = goodThingFor(useGoodThingsBefore(page.date, hard), page.date)
  const letters = useLetters()
  const letter = hard ? letters?.find((l) => !isSealed(l, today())) : undefined
  const wrote = [page.entry, g0.value, g1.value, g2.value, thank.value, answer.value].some(
    (v) => v.trim() !== '',
  )

  return (
    <div className="flex h-full min-h-0 flex-col gap-3 font-sans text-ink @max-[27rem]/page:-mx-2 @max-[27rem]/page:overflow-x-hidden @max-[27rem]/page:overflow-y-auto @max-[27rem]/page:px-2">
      <h2
        id={`${id}-grateful`}
        className="font-serif text-[34px] leading-tight font-semibold text-gratitude @max-[27rem]/page:text-[30px]"
      >
        Grateful for
      </h2>
      {hard && (
        <p aria-live="polite" className="-mt-1 font-serif text-[17px] text-muted italic">
          {wrote
            ? 'You wrote it down. That counts. Tomorrow is a new page.'
            : "Some days, one is enough. Or none. That's okay too."}
        </p>
      )}
      <ol aria-labelledby={`${id}-grateful`} className="flex flex-col gap-1.5">
        {grateful.map((draft, i) => (
          <li key={i} className="flex items-baseline gap-3.5">
            <span aria-hidden="true" className="w-5 shrink-0 font-serif text-[28px] font-bold text-gratitude">
              {i + 1}
            </span>
            <label htmlFor={`${id}-g${i}`} className="sr-only">
              Good thing {i + 1}
            </label>
            <input
              id={`${id}-g${i}`}
              type="text"
              value={draft.value}
              disabled={loading}
              autoComplete="off"
              placeholder={i === 0 && !loading ? (hard ? 'If there is one…' : 'Something good today…') : ''}
              onFocus={draft.onFocus}
              onBlur={() => {
                draft.onBlur()
                saver.flush()
              }}
              onChange={(e) => {
                const v = e.target.value
                draft.set(v)
                const next = grateful.map((d, j) => (j === i ? v : d.value)) as [string, string, string]
                saver.queue({ grateful: next })
              }}
              className={handInput}
            />
          </li>
        ))}
      </ol>

      <div className="flex flex-col">
        <label
          htmlFor={`${id}-thank`}
          className="font-serif text-[19px] font-semibold text-muted @max-[27rem]/page:text-[17px]"
        >
          Someone I want to thank
        </label>
        <input
          id={`${id}-thank`}
          type="text"
          value={thank.value}
          disabled={loading}
          autoComplete="off"
          placeholder={loading ? '' : 'Who, and for what?'}
          onFocus={thank.onFocus}
          onBlur={() => {
            thank.onBlur()
            saver.flush()
          }}
          onChange={(e) => {
            thank.set(e.target.value)
            saver.queue({ thankYou: e.target.value })
          }}
          className={`${handInput} text-[25px]`}
        />
      </div>

      <PromptCard
        prompt={prompt}
        answer={answer}
        disabled={loading}
        onCommit={saver.flush}
        onChange={(v) => {
          // Keep the question with the answer the first time something is written.
          saver.queue(page.prompt ? { answer: v } : { answer: v, prompt })
        }}
      />

      {hard && (memory || letter) && (
        <div className="flex shrink-0 flex-col gap-1 rounded-lg bg-chip/60 px-3.5 py-2.5 text-[14px] text-ink">
          {memory && (
            <p>
              <span className="text-muted">From a good day, {longDate(memory.date)}: </span>
              <span className="font-hand text-[20px]">{memory.text}</span>
            </p>
          )}
          {letter && (
            <p>
              You wrote yourself a letter.{' '}
              <Link to={paths.letters} className="font-semibold underline underline-offset-4">
                Read it
              </Link>
            </p>
          )}
        </div>
      )}

      <TagEditor
        tags={tags.value}
        disabled={loading}
        onChange={(next) => {
          tags.set(next)
          saver.queue({ tags: next }, true)
        }}
      />

      <div className="mt-auto flex min-h-6 shrink-0 items-center text-[13px] @max-[27rem]/page:text-sm">
        <SyncStatus />
      </div>
    </div>
  )
}
