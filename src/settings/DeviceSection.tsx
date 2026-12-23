import { useState } from 'react'
import { useAuthStore } from '@/auth'
import { downloadBackup, eraseThisDevice } from '@/data'
import { syncNow, useSyncStore } from '@/sync'
import { sectionHeading, settingsButton } from './styles'

type Step = 'idle' | 'confirm' | 'working' | 'syncFailed'

/**
 * Settings → This device: take the journal off this browser (a shared or borrowed computer, a phone
 * you're giving away). Signed in, it saves the latest changes to Drive first, then signs out and erases.
 */
export function DeviceSection() {
  const signedIn = useAuthStore((s) => s.status === 'signedIn')
  const [step, setStep] = useState<Step>('idle')
  const [failed, setFailed] = useState(false)

  const finish = async () => {
    setStep('working')
    try {
      if (useAuthStore.getState().status === 'signedIn') useAuthStore.getState().signOut()
      await eraseThisDevice()
      window.location.replace('/')
    } catch (err) {
      console.error('Could not erase this device', err)
      setFailed(true)
      setStep('idle')
    }
  }

  const confirm = async () => {
    if (!signedIn) return finish()
    setStep('working')
    await syncNow()
    if (useSyncStore.getState().status !== 'synced') setStep('syncFailed')
    else await finish()
  }

  return (
    <section aria-labelledby="device-heading" className="mt-6">
      <h3 id="device-heading" className={sectionHeading}>
        This device
      </h3>
      {step === 'idle' && (
        <>
          <p className="text-sm text-muted">
            {signedIn
              ? 'Using a shared or borrowed device? Sign out and remove your journal from this browser. Your copy in Google Drive stays.'
              : 'Your journal is saved only in this browser. You can erase it from here, for example before giving the device away.'}
          </p>
          <button
            type="button"
            onClick={() => setStep('confirm')}
            className={`${settingsButton.dangerOutline} mt-3`}
          >
            {signedIn ? 'Sign out and remove from this device' : 'Erase journal from this device'}
          </button>
          {failed && (
            <p role="alert" className="mt-2 text-sm text-danger">
              Something went wrong while erasing. Please try again.
            </p>
          )}
        </>
      )}

      {step === 'confirm' && (
        <div
          role="alertdialog"
          aria-labelledby="device-confirm"
          className="rounded-xl border-[1.5px] border-danger p-4"
        >
          <p id="device-confirm" className="text-sm text-ink">
            {signedIn
              ? "We'll save your latest changes to Google Drive, sign you out, and erase the journal from this browser. Sign in again any time to get it back."
              : "This erases your whole journal from this browser, and it isn't saved anywhere else. It can't be undone. Download a backup first if you want to keep it."}
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {!signedIn && (
              <button
                type="button"
                onClick={() => void downloadBackup()}
                className={settingsButton.secondary}
              >
                Download backup
              </button>
            )}
            <button type="button" onClick={() => void confirm()} className={settingsButton.danger}>
              {signedIn ? 'Remove from this device' : 'Erase everything'}
            </button>
            <button type="button" onClick={() => setStep('idle')} className={settingsButton.secondary}>
              Cancel
            </button>
          </div>
        </div>
      )}

      {step === 'working' && (
        <p role="status" className="text-sm text-muted">
          {signedIn ? 'Saving to Google Drive, then removing…' : 'Erasing…'}
        </p>
      )}

      {step === 'syncFailed' && (
        <div
          role="alertdialog"
          aria-labelledby="device-syncfail"
          className="rounded-xl border-[1.5px] border-danger p-4"
        >
          <p id="device-syncfail" className="text-sm text-ink">
            Couldn't save your latest changes to Google Drive. If you remove the journal now, anything written
            since the last sync is lost.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" onClick={() => void confirm()} className={settingsButton.secondary}>
              Try again
            </button>
            <button type="button" onClick={() => void finish()} className={settingsButton.danger}>
              Remove anyway
            </button>
            <button type="button" onClick={() => setStep('idle')} className={settingsButton.secondary}>
              Cancel
            </button>
          </div>
        </div>
      )}
    </section>
  )
}
