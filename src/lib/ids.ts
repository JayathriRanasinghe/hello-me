/** Random id for new records (VisionItem, Letter, Photo). */
export function newId(): string {
  return crypto.randomUUID()
}
