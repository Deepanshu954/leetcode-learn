# leetcode-learn

An interactive guide to how [Leetcode_project](https://github.com/anirudh0510/Leetcode_project)
works, end to end. Press Submit on the first page: your program runs in the browser, and its request
travels through the system step by step.

## What is in it

| Chapter | Contents |
|---|---|
| How it works | 14 pages on every part, with the real code beside the text |
| The design | Requirements, qualities, an estimate, the API, the data, the trade-offs |
| Build it step by step | Eight steps from an empty folder to the whole project, then what to change next |
| Watch it work | Twelve requests to play on the system map, and a lab with ten real bugs |
| Hands on | Seven demos: judge, login token, unique index, polling, chat, passwords, signed upload |
| Explain it | Fifteen interview questions with spoken answers, and a timer |

Progress and guesses stay in the reader's browser. Light and dark, phone and desktop, left and right
arrow keys to turn pages.

## Run it

```bash
npm ci
npm run dev
```

`npm run build` writes a static site to `dist/`. It uses relative addresses, so any static host and
any folder will do.

## How it stays correct

- **No code is typed by hand.** `src/data/excerpts.json` is copied from the project, at the commit in
  `src/lib/source.ts`. After changing a line reference, run `npm run excerpts`.
- **Behaviour was observed, not assumed.** `experiments/` runs the project as committed and with ten
  suggested fixes, and the guide reads its measured values from `experiments/results.json`.
- **Fixes are suggestions.** They live in `src/data/fixes.ts` and are not part of the project.
- **The tests** compare every excerpt with the project, make sure none of its credentials end up
  here, and open every page.

```bash
git clone https://github.com/anirudh0510/Leetcode_project ../Leetcode_project
npm test -- --run      # or set REPO_DIR to another clone
```

If the project moves on, check out the new commit there, update `COMMIT` and the commit in
`.github/workflows/ci.yml`, then run the experiments, the excerpts and the tests again.

## Where things are

| Path | What |
|---|---|
| `src/data/` | All content, as typed data |
| `src/lib/` | The logic behind the demos, ported from the project |
| `src/components/`, `src/pages/`, `src/demos/` | The interface |
| `experiments/` | The evidence, see its own README |

Built with Vite, React, TypeScript and plain CSS.
