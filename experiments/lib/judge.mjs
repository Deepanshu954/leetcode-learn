// Stand-in for Judge0's two batch endpoints. It really compiles and runs the test programs in
// programs.mjs, and answers with the status ids from Judge0's own app/enumerations/status.rb.
import http from 'node:http';
import { spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const DESCRIPTION = { 1: 'In Queue', 2: 'Processing', 3: 'Accepted', 4: 'Wrong Answer', 5: 'Time Limit Exceeded', 6: 'Compilation Error', 11: 'Runtime Error (NZEC)' };
const MAX_BATCH = 20; // MAX_SUBMISSION_BATCH_SIZE in judge0.conf
const TIME_LIMIT_MS = 2000;
const jobs = new Map();
const builds = new Map();
// A real judge is a network call away; without a delay the unpaced polling would flood the machine.
const defaults = () => ({ mode: 'ok', busyMs: 0, roundTripMs: 20, batches: 0, statusRequests: 0 });
const state = defaults();

const run = (cmd, args, cwd, input, ms) =>
  new Promise((done) => {
    const started = performance.now();
    const child = spawn(cmd, args, { cwd });
    let out = '';
    let err = '';
    let late = false;
    const timer = setTimeout(() => {
      late = true;
      child.kill('SIGKILL');
    }, ms);
    child.stdout.on('data', (d) => (out += d));
    child.stderr.on('data', (d) => (err += d));
    child.stdin.on('error', () => {});
    child.on('close', (code) => {
      clearTimeout(timer);
      done({ code, out, err, late, seconds: (performance.now() - started) / 1000 });
    });
    child.stdin.end(input);
  });

const LANGUAGES = {
  63: { file: 'main.js', run: ['node', ['main.js']] },
  54: { file: 'main.cpp', build: ['g++', ['-O1', '-o', 'main', 'main.cpp']], run: ['./main', []] },
  62: { file: 'Main.java', build: ['javac', ['Main.java']], run: ['java', ['-cp', '.', 'Main']] },
};

function prepare(languageId, source) {
  const key = `${languageId}\n${source}`;
  if (!builds.has(key)) {
    builds.set(key, (async () => {
      const language = LANGUAGES[languageId];
      const dir = mkdtempSync(join(tmpdir(), 'judge-'));
      writeFileSync(join(dir, language.file), source);
      if (language.build) {
        const built = await run(...language.build, dir, '', 30_000);
        if (built.code !== 0) return { compileOutput: built.err };
      }
      return { dir, command: language.run };
    })());
  }
  return builds.get(key);
}

async function judge(job) {
  await new Promise((r) => setTimeout(r, state.busyMs));
  job.status_id = 2;
  const ready = await prepare(job.language_id, job.source_code);
  if (ready.compileOutput) return Object.assign(job, { status_id: 6, compile_output: ready.compileOutput });
  const r = await run(...ready.command, ready.dir, job.stdin ?? '', TIME_LIMIT_MS);
  Object.assign(job, { stdout: r.out || null, stderr: r.err || null, time: r.seconds.toFixed(3), memory: 1024 });
  if (r.late) job.status_id = 5;
  else if (r.code !== 0) job.status_id = 11;
  else job.status_id = r.out.trimEnd() === (job.expected_output ?? '').trimEnd() ? 3 : 4;
}

const view = ({ source_code: _, ...job }) => ({ stdout: null, stderr: null, compile_output: null, time: null, memory: null, ...job, status: { id: job.status_id, description: DESCRIPTION[job.status_id] } });

http
  .createServer(async (req, res) => {
    const url = new URL(req.url, 'http://judge');
    let body = '';
    for await (const chunk of req) body += chunk;
    const send = (code, value) => {
      res.writeHead(code, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(value));
    };
    if (url.pathname === '/__state') {
      if (req.method === 'POST') Object.assign(state, defaults(), JSON.parse(body || '{}'));
      return send(200, state);
    }
    if (state.roundTripMs) await new Promise((r) => setTimeout(r, state.roundTripMs));
    if (state.mode === 'refuse') return send(429, { message: 'quota used up' });
    if (req.method === 'POST') {
      state.batches++;
      const { submissions } = JSON.parse(body);
      if (submissions.length > MAX_BATCH) return send(400, { error: `at most ${MAX_BATCH} submissions in a batch` });
      return send(201, submissions.map((s) => {
        const job = { ...s, token: randomUUID(), status_id: 1 };
        jobs.set(job.token, job);
        judge(job);
        return { token: job.token };
      }));
    }
    state.statusRequests++;
    return send(200, { submissions: url.searchParams.get('tokens').split(',').map((t) => view(jobs.get(t))) });
  })
  .listen(Number(process.env.JUDGE_PORT), '127.0.0.1');
