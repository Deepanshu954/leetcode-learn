# leetcode-learn

An interactive guide to how [Leetcode_project](https://github.com/anirudh0510/Leetcode_project)
works, end to end. Vite, React, TypeScript and plain CSS.

> **Work in progress, paused.** The site does not run yet: `npm run dev` and `npm run build` need
> the missing files listed below.

## Done

- `experiments/`: runs the project as committed and with ten suggested fixes, and records both in `results.json`
- `src/data/`: all content (documentation, design, build steps, requests, bug lab, 15 questions)
- `src/lib/`: the logic behind the demos, with tests
- `src/components/` and `src/pages/`: navigation, system map, sequence diagrams, code panes, and the
  documentation, build, compare, request and bug lab pages. Not yet seen in a browser

## Still to do

1. `src/main.tsx`, `src/App.tsx` (routes from `src/data/nav.ts`) and all styles in `src/styles/`
2. Overview page: a working Submit button on the system map, part details, chapter balloons
3. Question list, question page and timed practice
4. Seven demo screens in `src/demos/`: judge, token, index, polling, chat, signup, upload
5. `src/content.test.tsx`: excerpts match the project, no credentials appear, every page renders
6. CI workflow, then a check of every page on desktop and phone, in light and dark
7. Record three more values in the experiments: how long `waiting(1000)` really takes (typed by hand
   in `docs-reference.ts` for now), which of two videos is shown, and a sign-up that sends its own
   `problemSolved`

## Commands

```bash
npm ci
npm test -- --run
REPO_DIR=/path/to/Leetcode_project npm run excerpts      # after changing a line reference
REPO_DIR=/path/to/Leetcode_project npm run experiments   # see experiments/README.md
```

Code excerpts are copied from the project by a script, never typed. Suggested fixes live in
`src/data/fixes.ts` and are not part of the project.
