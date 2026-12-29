# Work timer

Tells you when you can go home. Paste your WTIS entry and exit log and it shows your finish time, how long you have worked and how much of your break counts.

Built with Vite, Svelte 5 and TypeScript. Everything runs in the browser and your log stays in `localStorage`.

## Run it

```sh
npm install
npm run dev      # dev server with hot reload
npm test         # unit tests (Vitest)
npm run check    # type check (svelte-check)
npm run build    # static site in dist/
```

## Log format

With the companion browser extension installed, **Import from WTIS** fills in today's log. Without it, copy the WTIS table and paste it anywhere on the page. It replaces the previous log. Each row has five columns: type, location, time, processed, valid.

```
Entry   Main entrance (A 1)   2026-12-24 09:46:21   Yes   Yes
Exit    Main entrance (A 1)   2026-12-24 13:17:40   Yes   Yes
```

You can also type short rows by hand: `Entry`, a location and a time, separated by a tab or two spaces. The time is `YYYY-MM-DD HH:MM[:SS]`, or just `HH:MM[:SS]` for today.

## How the time is calculated

- An Entry followed by an Exit makes one interval. If the last valid row is an Entry, that interval runs until now.
- Rows with `Valid? No` are ignored. `Processing` rows count normally.
- The gaps between intervals are your breaks.
- On a normal day a break is paid up to 30 minutes, so the target is `8h − min(break, 30 min)`. Any break up to 30 minutes gives the same finish time. Each minute beyond that moves it later.
- **Friday mode** counts 7.5h of time in the office. Breaks earn no credit, so every minute out moves the finish time later. It is on by default on Fridays and off on other days. You can switch it on any day, and your choice lasts for that day only. The day is the one in the log, or today if the log is empty.
- The finish time is now plus the time left to the target. It only shows while you are inside, because it depends on when you come back.
- Only the latest day in the log is counted.
- Odd rows show a warning: a second Entry in a row closes the previous interval at that Entry, and an Exit with no Entry is skipped.

## Layout

```
src/lib/         parser, metrics, arc layout and formatting, with tests
src/components/  Sky (the arc and sun), Readout, Switch, Notify, ThemeToggle, Intervals, LogInput
src/App.svelte   state, localStorage, notifications and the one-second clock
src/app.css      color tokens and base styles
```

## Deploy

Every push to `main` tests, builds and publishes the site with `.github/workflows/deploy.yml`. This needs **Settings → Pages → Source** set to **GitHub Actions**. With "Deploy from a branch", GitHub publishes the unbuilt source and the page stays blank.
