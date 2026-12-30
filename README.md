# Life

A private, single-user app for today's Top 3, tomorrow's picks, an inbox and "last time I did this".

**Status:** the interface runs on sample data held in memory. Sign-in, sync, install and deployment come next, along with deploy and export instructions.

## Run

Needs Node 22 or later.

```sh
npm install
npm run dev
```

## Test

```sh
npm test            # dates, rollover, 3-task limit, undo
npx playwright install chromium   # once
npm run test:e2e    # the app in a phone-sized and a desktop browser
```

## How it fits together

- `src/lib`: rules with no UI or storage. Rollover is `viewTasks` in `tasks.ts`: a task's place follows from its planned day and today's date, so nothing is written at midnight.
- `src/data/store.ts`: the storage interface. Every change is a list of operations, which is also how Undo works.
- `src/screens`, `src/ui`: the interface.
- `src/preview`: sample data and preview controls, removed once real data is connected.
