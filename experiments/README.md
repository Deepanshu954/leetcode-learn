# Experiments

Everything the guide says the project *does* was observed by running it. This folder is that run.

`run.mjs` makes two copies of the project, one as committed and one with the suggested fixes from
[`src/data/fixes.ts`](../src/data/fixes.ts), starts both, asks them the same things over HTTP and in
a browser, and writes what happened to `results.json`. The guide reads its measured values from that
file, and `src/content.test.tsx` checks that the two agree.

## Run it

You need Node 22.18 or later, `mongod`, `redis-server`, `redis-cli`, `g++` and a JDK. The browser
checks also need Playwright with Chromium; without it they are skipped.

```bash
git clone https://github.com/anirudh0510/Leetcode_project ../Leetcode_project
npm run experiments
```

`REPO_DIR`, `MONGOD` and `REDIS_SERVER` point it at other locations. It takes about a minute.

## What is real and what is a stand-in

| Part | In the experiments |
|---|---|
| Backend and frontend | The project's own code, with the dependency versions from its lock files |
| MongoDB, Redis | Real servers, started empty on this machine |
| Judge0 | `lib/judge.mjs`: compiles and runs the programs, answers with Judge0's status ids |
| Gemini, Cloudinary | `lib/services.mjs`: records what it is sent and gives a fixed answer |

`lib/redirect.cjs` changes only the addresses of outside services. The project's `.env` files are
never copied or read, so no real account is contacted.

Two edits are needed before the backend runs at all, and both are findings in themselves:
`npm ci` needs `--legacy-peer-deps`, and on Linux `src/Models` has to be renamed to `src/models`.
