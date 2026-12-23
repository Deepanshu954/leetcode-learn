// A lane is one complete running copy of the project: MongoDB, Redis, judge, outside services,
// backend and (for the browser checks) the built frontend. Nothing is shared between lanes.
import { spawn, execFile } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, readFileSync, renameSync, symlinkSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import net from 'node:net';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { Visitor, state } from './client.mjs';

export const exec = promisify(execFile);
const here = dirname(fileURLToPath(import.meta.url));
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const listening = (port) =>
  new Promise((done) => {
    const socket = net.connect(port, '127.0.0.1');
    socket.on('connect', () => (socket.destroy(), done(true)));
    socket.on('error', () => done(false));
  });

async function until(check, what, ms = 20_000) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    if (await check()) return;
    await sleep(100);
  }
  throw new Error(`Timed out waiting for ${what}`);
}

/** Copies one half of the project. The committed .env files are never copied or read. */
export function copyProject(repo, part, to) {
  cpSync(join(repo, part), to, {
    recursive: true,
    filter: (path) => !['node_modules', 'dist', '.DS_Store'].includes(basename(path)) && !basename(path).startsWith('.env'),
  });
}

/** Applies the guide's suggested fixes to a copy, bottom-up so the line numbers stay valid. */
export function applyFixes(fixes, part, to) {
  const edits = fixes.flatMap((f) => f.edits).filter((e) => e.path.startsWith(`${part}/`)).sort((a, b) => b.from - a.from);
  for (const edit of edits) {
    const file = join(to, edit.path.slice(part.length + 1));
    const lines = readFileSync(file, 'utf8').split('\n');
    lines.splice(edit.from - 1, edit.to - edit.from + 1, ...edit.with.split('\n'));
    writeFileSync(file, lines.join('\n'));
  }
}

export class Lane {
  constructor({ name, dir, base, mongod, redisServer }) {
    Object.assign(this, { name, dir, mongod, redisServer });
    this.ports = { mongo: base, redis: base + 1, judge: base + 2, services: base + 3, api: base + 4, web: base + 5 };
    this.api = `http://127.0.0.1:${this.ports.api}`;
    this.web = `http://localhost:${this.ports.web}`;
    this.children = {};
    mkdirSync(dir, { recursive: true });
  }

  spawn(key, command, args, options = {}) {
    const child = spawn(command, args, { stdio: ['ignore', 'pipe', 'pipe'], ...options });
    child.log = '';
    child.stdout.on('data', (d) => (child.log += d));
    child.stderr.on('data', (d) => (child.log += d));
    child.on('exit', () => (child.gone = true));
    this.children[key] = child;
    return child;
  }

  async stop(key) {
    const child = this.children[key];
    if (!child || child.gone) return;
    child.kill();
    await until(() => child.gone, `${this.name} ${key} to stop`);
  }

  async startMongo() {
    const data = join(this.dir, 'mongo');
    mkdirSync(data, { recursive: true });
    this.spawn('mongo', this.mongod, ['--dbpath', data, '--port', String(this.ports.mongo), '--bind_ip', '127.0.0.1']);
    await until(() => listening(this.ports.mongo), 'MongoDB');
  }

  async startRedis() {
    this.spawn('redis', this.redisServer, ['--port', String(this.ports.redis), '--bind', '127.0.0.1', '--save', '', '--appendonly', 'no', '--dir', this.dir]);
    await until(() => listening(this.ports.redis), 'Redis');
  }

  env() {
    return {
      ...process.env,
      PORT: String(this.ports.api),
      DB_CONNECT_STRING: `mongodb://127.0.0.1:${this.ports.mongo}/lab`,
      JWT_KEY: 'only-for-this-experiment',
      REDIS_PASS: 'unused',
      GEMINI_KEY: 'unused',
      CLOUDINARY_CLOUD_NAME: 'lab',
      CLOUDINARY_API_KEY: 'unused',
      CLOUDINARY_API_SECRET: 'unused',
      LOCAL_REDIS_URL: `redis://127.0.0.1:${this.ports.redis}`,
      JUDGE_URL: `http://127.0.0.1:${this.ports.judge}`,
      SERVICES_URL: `http://127.0.0.1:${this.ports.services}`,
      JUDGE_PORT: String(this.ports.judge),
      SERVICES_PORT: String(this.ports.services),
    };
  }

  /** Starts the backend and waits until it listens, or until `ms` have passed. */
  async startApi({ ms = 15_000, mustListen = true } = {}) {
    this.spawn('api', 'node', ['-r', join(here, 'redirect.cjs'), 'src/index.js'], { cwd: join(this.dir, 'backend'), env: this.env() });
    const ready = until(async () => this.children.api.gone || (await listening(this.ports.api)), 'the backend', ms);
    if (mustListen) await ready;
    else await ready.catch(() => {});
    if (mustListen && this.children.api.gone) throw new Error(`Backend stopped:\n${this.children.api.log}`);
  }

  async start() {
    this.spawn('judge', 'node', [join(here, 'judge.mjs')], { env: this.env() });
    this.spawn('services', 'node', [join(here, 'services.mjs')], { env: this.env() });
    await Promise.all([this.startMongo(), this.startRedis(), until(() => listening(this.ports.judge), 'the judge'), until(() => listening(this.ports.services), 'services')]);
    const require = createRequire(join(this.dir, 'backend', 'package.json'));
    const { MongoClient, ObjectId } = require('mongodb');
    this.ObjectId = ObjectId;
    this.mongo = await new MongoClient(this.env().DB_CONNECT_STRING).connect();
    this.db = this.mongo.db();
    await this.startApi();
  }

  async startWeb() {
    const cwd = join(this.dir, 'frontend');
    const config = `import base from './vite.config.js';
export default { ...base, preview: { proxy: { '/api': { target: '${this.api}', rewrite: (path) => path.slice(4) } } } };`;
    writeFileSync(join(cwd, 'lane.config.mjs'), config);
    const vite = join(cwd, 'node_modules', '.bin', 'vite');
    await exec(vite, ['build'], { cwd, env: { ...process.env, VITE_API_URL: '/api' } });
    this.spawn('web', vite, ['preview', '--host', 'localhost', '--port', String(this.ports.web), '--strictPort', '--config', 'lane.config.mjs'], { cwd });
    await until(async () => (await fetch(this.web).catch(() => null))?.ok, 'the web page');
  }

  async close() {
    await this.mongo?.close().catch(() => {});
    await Promise.all(Object.keys(this.children).map((key) => this.stop(key)));
  }

  judge = (change) => state(this.env().JUDGE_URL, change);
  services = (change) => state(this.env().SERVICES_URL, change);
  id = (hex) => new this.ObjectId(hex);

  /** Signs up through the API. */
  async visitor(firstName) {
    const visitor = new Visitor(this.api);
    visitor.email = `${firstName.toLowerCase()}@example.com`;
    visitor.signUp = await visitor.post('/user/register', { firstName, emailId: visitor.email, password: 'Abcdef1!' });
    visitor.id = visitor.signUp.data?.user?._id;
    return visitor;
  }

  /** The project has no way to create the first admin, so it is done in the database. */
  async admin(firstName = 'Admin') {
    const admin = await this.visitor(firstName);
    await this.db.collection('users').updateOne({ _id: this.id(admin.id) }, { $set: { role: 'admin' } });
    await admin.post('/user/login', { emailId: admin.email, password: 'Abcdef1!' });
    return admin;
  }

  user = (visitor) => this.db.collection('users').findOne({ _id: this.id(visitor.id) });
  submissions = (visitor) => this.db.collection('submissions').find({ userId: this.id(visitor.id) }).toArray();
}

export const linkModules = (from, to) => {
  if (!existsSync(join(to, 'node_modules'))) symlinkSync(join(from, 'node_modules'), join(to, 'node_modules'));
};
export const renameModels = (backend) => renameSync(join(backend, 'src', 'Models'), join(backend, 'src', 'models'));
