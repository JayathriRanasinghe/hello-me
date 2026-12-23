# Security model

Hello, Me has no server. Everything below follows from that: the journal lives in the browser
(IndexedDB) and, if the person signs in, in a hidden app folder in their own Google Drive.

## What protects what

| Threat                                   | Protection                                                                                                                                                              |
| ---------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Someone picks up your unlocked device    | **App lock** (Settings → App lock): a 4–8 digit passcode, asked for on open and after time in the background.                                                           |
| A shared or borrowed computer            | Settings → This device → **Sign out and remove from this device** (saves to Drive first).                                                                               |
| Injected script stealing the Drive token | Strict **Content-Security-Policy** (`vercel.json`): only this site and Google's sign-in/Drive endpoints; no inline scripts; no framing. React escapes all text.         |
| Other apps reading the journal in Drive  | The `drive.appdata` scope: the folder is private to this app's OAuth client. The app can't see the rest of Drive either.                                                |
| Corrupted or hand-edited Drive files     | Every incoming record is checked like a local save (`src/data/records.ts`); bad ones are ignored, huge fields refused, future timestamps from wrong clocks pulled back. |
| Browser clearing storage                 | `navigator.storage.persist()` after the first entry; a warning on iPhone/iPad Safari (7-day rule); backups (Settings → Backup); Drive sync.                             |
| Stolen access token                      | Kept in memory only, never written to disk; revoked on sign-out; it only reaches the app folder.                                                                        |

## What the app lock is, and isn't

The passcode is never stored. The device keeps a salted PBKDF2-SHA-256 hash (210,000 iterations), and
after five wrong tries the lock pauses for 30 seconds, doubling up to 15 minutes.

The lock is a **barrier in the app, not encryption**. Someone with the unlocked device and browser
developer tools can still read IndexedDB, and the copy in Google Drive is protected by the Google account,
not by the passcode. Letters to your future self are likewise _hidden_ until their date, not encrypted.

End-to-end encryption (a passphrase that encrypts the journal on the device and in Drive) would close
that gap; it is not built yet.

## Reporting a problem

Please open an issue at <https://github.com/JayathriRanasinghe/hello-me/issues>. For something that
shouldn't be public, use GitHub's private vulnerability reporting on the repository (Security → Report a
vulnerability).
