import { useId } from 'react'
import type { DayPage } from '@/data'
import { SyncStatus } from '@/sync'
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

/** Right page: three good things, someone to thank, the prompt, tags and the sync line. */
export function GratitudePage({ page, saver, loading }: GratitudePageProps) {
  const id = useId()
  const g0 = useDraft(page.grateful[0], saver.isBusy)
  const g1 = useDraft(page.grateful[1], saver.isBusy)
  const g2 = useDraft(page.grateful[2], saver.isBusy)
  const thank = useDraft(page.thankYou, saver.isBusy)
  const answer = useDraft(page.answer, saver.isBusy)
  const tags = useDraft(page.tags, saver.isBusy, sameList)
  const grateful = [g0, g1, g2]
  const prompt = page.prompt || promptFor(page.date)

  return (
    <div className="flex h-full min-h-0 flex-col gap-3 font-sans text-ink @max-[27rem]/page:-mx-2 @max-[27rem]/page:overflow-x-hidden @max-[27rem]/page:overflow-y-auto @max-[27rem]/page:px-2">
      <h2
        id={`${id}-grateful`}
        className="font-serif text-[34px] leading-tight font-semibold text-gratitude @max-[27rem]/page:text-[30px]"
      >
        Grateful for
      </h2>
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
              placeholder={i === 0 && !loading ? 'Something good today…' : ''}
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
