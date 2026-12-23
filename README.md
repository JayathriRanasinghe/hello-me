# Hello, Me

A diary and gratitude journal that feels like a real book — page turns and all.

**Try it:** <https://hello-me-journal.vercel.app> · free, no account needed

- **Daily pages:** diary on the left, three good things on the right
- **Vision board** for the year ahead: pin your dreams and stamp them done
- **Letters** to your past self, and sealed letters to your future self
- **Good things:** a monthly gratitude jar built from your daily pages
- **Holidays:** a Sri Lankan calendar of Poya days and public holidays

## Private by design

There is no Hello, Me server. Your journal lives in your browser (IndexedDB)
and syncs to a hidden app folder in **your own Google Drive**. Nobody else,
including the people who build this app, can read it.

## Develop

```bash
npm install
cp .env.example .env.local   # add your Google OAuth client ID
npm run dev                  # http://localhost:5173
npm run check                # lint, typecheck, tests, formatting
```

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for how it fits together and
[CONTRIBUTING.md](CONTRIBUTING.md) to help out.

## License

MIT
