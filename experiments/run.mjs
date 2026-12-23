// Runs the project twice, as committed and with the guide's suggested fixes, and records what each
// copy does. Usage: see README.md in this folder.
import { cpus, tmpdir } from 'node:os';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { FIXES } from '../src/data/fixes.ts';
import { Lane, applyFixes, copyProject, exec, linkModules, renameModels } from './lib/lane.mjs';
import { probeApi, probeOutages } from './lib/api-probes.mjs';
import { probeUi } from './lib/ui-probes.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const repo = resolve(process.env.REPO_DIR ?? join(root, '../Leetcode_project'));
const tools = { mongod: process.env.MONGOD ?? 'mongod', redisServer: process.env.REDIS_SERVER ?? 'redis-server' };
const work = mkdtempSync(join(tmpdir(), 'leetcode-lab-'));
const [BE, FE] = ['Day09', '09frontend'];
const started = Date.now();
const say = (text) => console.log(`${((Date.now() - started) / 1000).toFixed(0).padStart(3)} s  ${text}`);

const { stdout: commit } = await exec('git', ['-C', repo, 'rev-parse', 'HEAD']);
const results = { commit: commit.trim(), checkedOn: new Date().toISOString().slice(0, 10), machine: `Node ${process.version}, ${cpus().length} CPUs, everything on one machine` };

const committed = new Lane({ name: 'as committed', dir: join(work, 'committed'), base: 24100, ...tools });
const fixed = new Lane({ name: 'with fixes', dir: join(work, 'fixed'), base: 24200, ...tools });
const outage = new Lane({ name: 'outages', dir: join(work, 'outage'), base: 24300, ...tools });
const lanes = [committed, fixed, outage];

const require = createRequire(import.meta.url);
let playwright = null;
try {
  playwright = require('playwright');
} catch {
  say('Playwright is not installed: skipping the browser checks');
}

try {
  say('copying the project (without its .env files) and installing its locked dependencies');
  for (const lane of lanes) copyProject(repo, BE, join(lane.dir, 'backend'));
  for (const lane of [committed, fixed]) copyProject(repo, FE, join(lane.dir, 'frontend'));
  applyFixes(FIXES, BE, join(fixed.dir, 'backend'));
  applyFixes(FIXES, FE, join(fixed.dir, 'frontend'));

  const backend = join(committed.dir, 'backend');
  const plain = await exec('npm', ['ci', '--no-audit', '--no-fund'], { cwd: backend }).then(() => null, (e) => e);
  results.cleanInstall = { ok: !plain, message: plain ? /npm error (`npm ci`.*)/.exec(plain.stderr)?.[1] : 'installed' };
  await Promise.all([
    exec('npm', ['ci', '--legacy-peer-deps', '--no-audit', '--no-fund'], { cwd: backend }),
    exec('npm', ['ci', '--no-audit', '--no-fund'], { cwd: join(committed.dir, 'frontend') }),
  ]);
  for (const lane of [fixed, outage]) linkModules(backend, join(lane.dir, 'backend'));
  linkModules(join(committed.dir, 'frontend'), join(fixed.dir, 'frontend'));

  await committed.startApi({ mustListen: false });
  results.startOnLinux = { starts: !committed.children.api.gone, message: committed.children.api.log.split('\n').find((l) => l.startsWith('Error')) ?? 'started' };
  await committed.stop('api');
  for (const lane of lanes) renameModels(join(lane.dir, 'backend'));

  // How long does the project's own waiting(1000) wait? The lines are taken from each copy as they are.
  const timeWaiting = async (lane) => {
    const source = readFileSync(join(lane.dir, 'backend/src/utils/problemUtility.js'), 'utf8');
    const from = source.indexOf('const waiting');
    const waiting = new Function(`${source.slice(from, source.indexOf('const submitToken'))}; return waiting;`)();
    const before = performance.now();
    await waiting(1000);
    return Number((performance.now() - before).toFixed(1));
  };
  const [waited, waitedFixed] = [await timeWaiting(committed), await timeWaiting(fixed)];

  say('starting three copies');
  await Promise.all(lanes.map((lane) => lane.start()));
  const outages = probeOutages(outage); // mostly waiting, so it runs beside the rest
  const websites = playwright && Promise.all([committed.startWeb(), fixed.startWeb()]);
  say('asking the backends');
  [results.asCommitted, results.withFixes] = await Promise.all([probeApi(committed, 'explaination'), probeApi(fixed, 'explanation')]);

  results.asCommitted.waitingFor1000MsTakes = waited;
  results.withFixes.waitingFor1000MsTakes = waitedFixed;

  if (playwright) {
    await websites;
    say('looking at the pages');
    const browser = await playwright.chromium.launch();
    [results.asCommitted.page, results.withFixes.page] = await Promise.all([probeUi(committed, browser, 'explaination'), probeUi(fixed, browser, 'explanation')]);
    await browser.close();
  }
  say('waiting for the outage checks');
  Object.assign(results.asCommitted, await outages);
  writeFileSync(join(root, 'experiments/results.json'), `${JSON.stringify(results, null, 2)}\n`);
  say('wrote experiments/results.json');
} finally {
  await Promise.all(lanes.map((lane) => lane.close()));
}
