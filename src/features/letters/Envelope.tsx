/** A sealed envelope with a wax seal (sprout motif). Decorative except for the title. */
export function Envelope({ title, empty }: { title: string; empty?: boolean }) {
  return (
    <div className="relative aspect-[8/5] w-full max-w-[320px] shrink-0 rounded bg-[#EADBB8] shadow-[0_10px_24px_rgb(0_0_0/.2)] @max-[27rem]/page:max-w-[260px]">
      <svg viewBox="0 0 400 250" className="absolute inset-0 h-full w-full" aria-hidden="true">
        <path d="M0 0 200 140 400 0" fill="#E1CFA6" stroke="#C9B48A" strokeWidth="1.5" />
        <path d="M0 250 160 120M400 250 240 120" stroke="#C9B48A" strokeWidth="1.5" />
      </svg>
      {!empty && (
        <div
          aria-hidden="true"
          className="absolute top-[56%] left-1/2 flex size-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full @max-[27rem]/page:size-14 bg-[#8E2B3A] shadow-[0_3px_6px_rgb(0_0_0/.3),inset_0_0_0_5px_#7A2231]"
        >
          <svg
            width="38"
            height="24"
            viewBox="0 0 64 40"
            fill="none"
            stroke="#E2C67A"
            strokeWidth="3"
            strokeLinejoin="round"
          >
            <path d="M32 4C38 14 38 26 32 36C26 26 26 14 32 4Z" />
            <path d="M32 36C22 30 16 20 14 10C24 14 30 24 32 36Z" />
            <path d="M32 36C42 30 48 20 50 10C40 14 34 24 32 36Z" />
          </svg>
        </div>
      )}
      <p className="absolute right-3 bottom-3 left-5 truncate font-hand text-[26px] text-ink @max-[27rem]/page:bottom-2 @max-[27rem]/page:left-4 @max-[27rem]/page:text-[24px]">
        {title}
      </p>
    </div>
  )
}
