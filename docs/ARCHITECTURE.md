# Architecture

Hello, Me is a **local-first PWA with no backend**.

```
UI (React)  →  feature spreads  →  @/data repositories  →  IndexedDB (Dexie)
                                                              ↑↓
                                            sync engine  →  Google Drive appDataFolder
```

- **IndexedDB is the source of truth** on each device; the app works fully offline.
- **Sync** (`src/sync`) pushes and pulls changes in the background. Records carry
  `updatedAt`; the newest change wins per record. Deletes are tombstones (`deleted: true`).
- **Auth** (`src/auth`) uses Google Identity Services with the `drive.appdata` scope
  only: the app can see its own hidden folder and nothing else in the user's Drive.
- **Monthly good things are computed**, not stored, from that month's day pages.

## Folders

| Folder           | What lives there                                                |
| ---------------- | --------------------------------------------------------------- |
| `src/app`        | router, paths                                                   |
| `src/book`       | the book UI: shell, spreads, pages, page flip, tabs, navigation |
| `src/features/*` | one folder per section of the book                              |
| `src/data`       | models, Dexie schema, repositories, React hooks                 |
| `src/sync`       | sync engine, Drive client, merge                                |
| `src/auth`       | Google sign-in                                                  |
| `src/lib`        | dates (Sri Lanka time), ids                                     |
| `src/styles`     | design tokens and global CSS                                    |
| `docs/design`    | the design prototypes the UI follows                            |

## Drive layout

Flat files in the hidden `appDataFolder`, each `{ "version": 1, "records": [...] }`:

```
appDataFolder/
  days-2026-12.json     one file per month (tombstones included)
  vision.json
  letters.json
  settings.json
```

Photos are not synced yet. Setup of the Google OAuth client: [GOOGLE-SETUP.md](GOOGLE-SETUP.md).
