export const MAX_TAG_LENGTH = 32

/** Tidy a typed tag: trim, collapse spaces, drop stray commas/#, cap the length. */
export function normaliseTag(raw: string): string {
  return raw.replace(/[,#]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, MAX_TAG_LENGTH).trim()
}

/** Adds a tag unless it is empty or already there (case-insensitive). */
export function addTag(tags: readonly string[], raw: string): string[] {
  const tag = normaliseTag(raw)
  if (!tag || tags.some((t) => t.toLowerCase() === tag.toLowerCase())) return [...tags]
  return [...tags, tag]
}

export function removeTag(tags: readonly string[], tag: string): string[] {
  return tags.filter((t) => t !== tag)
}
