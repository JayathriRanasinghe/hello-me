/** Shared class names for the settings panel. */
export const sectionHeading = 'mb-2 text-xs font-semibold tracking-[.12em] text-label uppercase'

const base =
  'inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-full px-5 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink disabled:cursor-wait disabled:opacity-70'

export const settingsButton = {
  primary: `${base} bg-button text-button-text hover:brightness-125`,
  secondary: `${base} border border-line-strong bg-transparent text-ink hover:bg-chip`,
  danger: `${base} bg-[#8e3046] text-white hover:brightness-110`,
  dangerOutline: `${base} border-[1.5px] border-danger bg-transparent text-danger hover:bg-chip`,
}
