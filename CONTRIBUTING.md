# Contributing

Thanks for helping! A few ground rules:

1. Run `npm run check` before opening a pull request.
2. UI code imports the data layer from `@/data` and the book UI from `@/book` only.
3. Each feature lives in `src/features/<name>/`; keep changes inside it where you can.
4. No analytics, trackers or third-party requests: a diary must stay private.
5. Poya and holiday dates live in `src/features/calendar/data/<year>.json`.
   Take them from the official Sri Lankan government calendar and cite the source in the PR.
