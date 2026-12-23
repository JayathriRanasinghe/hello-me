import { useId, useRef, useState, type ChangeEvent } from 'react'
import { BackupError, downloadBackup, downloadMarkdown, restoreBackup } from '@/data'
import { sectionHeading, settingsButton } from './styles'

/** Settings → Backup: download everything, or merge a backup back in. */
export function BackupSection() {
  const fileRef = useRef<HTMLInputElement>(null)
  const inputId = useId()
  const [message, setMessage] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null)
  const [busy, setBusy] = useState(false)

  const run = (task: () => Promise<void>) => {
    setMessage(null)
    task().catch((err: unknown) => {
      console.error('Backup failed', err)
      setMessage({ kind: 'error', text: "Couldn't make the backup. Please try again." })
    })
  }

  const onFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setBusy(true)
    setMessage(null)
    try {
      const r = await restoreBackup(file)
      const parts = [
        r.restored === 1 ? 'Restored 1 entry.' : `Restored ${r.restored} entries.`,
        r.unchanged > 0 && `${r.unchanged} already up to date here.`,
        r.skipped > 0 && `${r.skipped} couldn't be read and ${r.skipped === 1 ? 'was' : 'were'} skipped.`,
      ]
      setMessage({ kind: 'ok', text: parts.filter(Boolean).join(' ') })
    } catch (err) {
      if (!(err instanceof BackupError)) console.error('Restore failed', err)
      setMessage({
        kind: 'error',
        text: err instanceof BackupError ? err.message : "Couldn't restore that file. Please try again.",
      })
    } finally {
      setBusy(false)
    }
  }

  return (
    <section aria-labelledby="backup-heading" className="mt-6">
      <h3 id="backup-heading" className={sectionHeading}>
        Backup
      </h3>
      <p className="text-sm text-muted">
        Keep a copy of your journal as a file. You can restore it on any device; newer writing is never
        overwritten. Photos aren't included yet.
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" onClick={() => run(downloadBackup)} className={settingsButton.primary}>
          Download backup
        </button>
        <button type="button" onClick={() => run(downloadMarkdown)} className={settingsButton.secondary}>
          Download as text
        </button>
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          disabled={busy}
          aria-busy={busy}
          className={settingsButton.secondary}
        >
          {busy ? 'Restoring…' : 'Restore from backup'}
        </button>
        <input
          id={inputId}
          ref={fileRef}
          type="file"
          accept=".json,application/json"
          aria-label="Backup file to restore"
          className="sr-only"
          tabIndex={-1}
          onChange={(e) => void onFile(e)}
        />
      </div>
      {message && (
        <p
          role={message.kind === 'error' ? 'alert' : 'status'}
          className={`mt-2 text-sm ${message.kind === 'error' ? 'text-danger' : 'text-ink'}`}
        >
          {message.text}
        </p>
      )}
    </section>
  )
}
