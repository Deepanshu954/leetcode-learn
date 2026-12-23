// What the backend does, seen from outside: HTTP replies, stored documents, and whether it survives.
import { execFileSync } from 'node:child_process';
import net from 'node:net';
import { sleep } from './lane.mjs';
import { Visitor } from './client.mjs';
import { PROGRAMS, RIGHT, WRONG_ON_HIDDEN, forDatabase, fromForm } from './programs.mjs';

const brief = ({ status, data }) => ({ status, message: typeof data === 'string' ? data : (data.message ?? data.error ?? JSON.stringify(data)) });
/** The line of a compiler or runtime message that names the error. */
const firstError = (text) => {
  if (!text) return null;
  const line = text.split('\n').find((l) => /error:/i.test(l)) ?? text.split('\n')[0];
  return line.replace(/^.*?(error:)/i, '$1').trim();
};
const correct = { code: RIGHT.javascript, language: 'javascript' };

export async function probeApi(lane, spelling) {
  const out = {};
  const users = lane.db.collection('users');

  // A fresh database: the first person signs up, then a second.
  const admin = await lane.admin();
  const second = await lane.visitor('Second');
  out.secondSignUp = brief(second.signUp);

  // Creating problems.
  await lane.judge({});
  out.createForm = brief(await admin.post('/problem/create', fromForm()));
  out.createForm.judgeBatches = (await lane.judge()).batches;
  out.linkedListTag = brief(await admin.post('/problem/create', fromForm({ title: 'Reverse a List', tags: 'linkedList' })));
  if (out.createForm.status !== 201) await admin.post('/problem/create', forDatabase(spelling));
  const list = async () => (await admin.get('/problem/getAllProblem')).data;
  const problem = (await list()).find((p) => p.title === 'Add Two Numbers')._id;
  out.referenceWrongOnHidden = brief(await admin.post('/problem/create', forDatabase(spelling, { title: 'Hidden Slip', referenceSolution: [{ language: 'JavaScript', completeCode: WRONG_ON_HIDDEN }] })));
  out.updateTitleOnly = brief(await admin.put(`/problem/update/${problem}`, { title: 'New title' }));

  // Two people solve the same problem.
  await admin.post(`/submission/submit/${problem}`, correct);
  const solver = second.id ? second : await lane.visitor('Second');
  const solved = await solver.post(`/submission/submit/${problem}`, correct);
  out.secondSolver = { ...(solved.status === 201 ? { status: 201, message: 'accepted' } : brief(solved)), stored: (await lane.submissions(solver)).map((s) => s.status) };

  // From here on the unique index is out of the way, as in a database that already had users.
  await users.dropIndex('problemSolved_1').catch(() => {});

  out.verdicts = [];
  for (const { name, code, language } of PROGRAMS) {
    const visitor = await lane.visitor(`P${name.replace(/\W/g, '')}`);
    const run = await visitor.post(`/submission/run/${problem}`, { code, language });
    await visitor.post(`/submission/submit/${problem}`, { code, language });
    const [stored] = await lane.submissions(visitor);
    out.verdicts.push({
      program: name,
      judge: run.data.testCases[0].status.description,
      judgeId: run.data.testCases[0].status_id,
      stored: stored.status,
      message: firstError(stored.errorMessage),
      solved: (await lane.user(visitor)).problemSolved.length === 1,
    });
  }

  out.polling = [];
  for (const roundTripMs of [50, 100, 200]) {
    const visitor = await lane.visitor(`Poll${'abcd'[roundTripMs / 50 - 1]}`);
    await lane.judge({ busyMs: 2000, roundTripMs });
    const reply = await visitor.post(`/submission/submit/${problem}`, correct);
    out.polling.push({ judgeBusyMs: 2000, roundTripMs, statusRequests: (await lane.judge()).statusRequests, tookMs: reply.ms });
  }

  const unlucky = await lane.visitor('Unlucky');
  await lane.judge({ mode: 'refuse' });
  out.judgeRefuses = { run: brief(await unlucky.post(`/submission/run/${problem}`, correct)), submit: brief(await unlucky.post(`/submission/submit/${problem}`, correct)), stored: (await lane.submissions(unlucky))[0].status };
  await lane.judge({});

  const many = Array.from({ length: 21 }, (_, i) => ({ input: `${i} 1`, output: String(i + 1) }));
  out.over20Tests = { create: (await admin.post('/problem/create', forDatabase(spelling, { title: 'Many Tests', hiddenTestCases: many }))).status };
  out.over20Tests.submit = (await unlucky.post(`/submission/submit/${(await list()).find((p) => p.title === 'Many Tests')._id}`, correct)).status;

  const twice = await lane.visitor('Twice');
  await Promise.all([1, 2].map(() => twice.post(`/submission/submit/${problem}`, correct)));
  out.twoSubmitsAtOnce = { entriesInSolvedList: (await lane.user(twice)).problemSolved.length };

  // What someone who has solved nothing receives.
  const fresh = await lane.visitor('Fresh');
  const sent = (await fresh.get(`/problem/problemById/${problem}`)).data;
  out.problemReply = { fields: Object.keys(sent), referenceSolutions: sent.referenceSolution.length, hiddenTests: 'hiddenTestCases' in sent };
  out.emptyHistory = await new Promise((done) => {
    let raw = '';
    const socket = net.connect(lane.ports.api, '127.0.0.1', () => socket.write(`GET /problem/submittedProblem/${problem} HTTP/1.1\r\nHost: lab\r\nCookie: token=${fresh.token}\r\n\r\n`));
    const finish = (serverClosed) => (socket.destroy(), done({ status: Number(raw.split(' ')[1]), body: raw.split('\r\n\r\n')[1], serverClosedConnection: serverClosed }));
    const timer = setTimeout(() => finish(false), 1000);
    socket.on('data', (d) => (raw += d));
    socket.on('close', () => (clearTimeout(timer), finish(true)));
  });

  // Signing in and out.
  out.cookie = fresh.setCookie.replace(/^token=[^;]+/, 'token=<jwt>').replace(/Expires=[^;]+/, 'Expires=<in 1 hour>');
  out.tokenPayload = Object.keys(JSON.parse(Buffer.from(fresh.token.split('.')[1], 'base64url')));
  const stranger = new Visitor(lane.api);
  out.signIn = {
    unknownEmail: brief(await stranger.post('/user/login', { emailId: 'nobody@example.com', password: 'Abcdef1!' })),
    wrongPassword: brief(await stranger.post('/user/login', { emailId: fresh.email, password: 'Wrong123!' })),
    emailAsOperator: (await stranger.post('/user/login', { emailId: { $gt: '' }, password: 'Abcdef1!' })).status,
    weakPassword: brief(await stranger.post('/user/register', { firstName: 'Weak', emailId: 'weak@example.com', password: 'password1' })),
  };
  const oldToken = fresh.token;
  await fresh.post('/user/logout');
  const redis = (...args) => execFileSync('redis-cli', ['-p', String(lane.ports.redis), ...args]).toString().trim();
  const replay = new Visitor(lane.api);
  replay.token = oldToken;
  out.logout = { key: 'token:<jwt>', value: redis('GET', `token:${oldToken}`), secondsLeft: Number(redis('TTL', `token:${oldToken}`)), oldTokenAgain: brief(await replay.get('/user/check')) };

  // Roles.
  await users.updateOne({ _id: lane.id(admin.id) }, { $set: { role: 'user' } });
  const slip = (await list()).find((p) => p.title === 'Hidden Slip')._id;
  out.demotedAdmin = brief(await admin.del(`/problem/delete/${slip}`));
  await users.updateOne({ _id: lane.id(admin.id) }, { $set: { role: 'admin' } });

  // Videos, and what deleting a problem leaves behind.
  const signed = (await admin.get(`/video/create/${problem}`)).data;
  out.uploadSignature = { fields: Object.keys(signed), signatureLength: signed.signature.length };
  await admin.post('/video/save', { problemId: problem, cloudinaryPublicId: signed.public_id, secureUrl: 'https://res.cloudinary.com/lab/video/upload/v1/x.mp4', duration: 60 });
  out.thumbnail = (await admin.get(`/problem/problemById/${problem}`)).data.thumbnailUrl.replace(/leetcode-solutions\/\S+?(\?|')/, 'leetcode-solutions/<id>$1').replace(/\?_a=[^']+/, '');
  await admin.post('/video/save', { problemId: problem, cloudinaryPublicId: `${signed.public_id}9`, secureUrl: 'https://res.cloudinary.com/lab/video/upload/v1/newer.mp4', duration: 60 });
  out.afterSecondVideo = (await admin.get(`/problem/problemById/${problem}`)).data.secureUrl.endsWith('newer.mp4') ? 'the newer one is shown' : 'the older one is still shown';
  const eager = new Visitor(lane.api);
  const claimed = await eager.post('/user/register', { firstName: 'Eager', emailId: 'eager@example.com', password: 'Abcdef1!', problemSolved: [problem] });
  out.signUpWithOwnSolvedList = { status: claimed.status, storedAsSolved: (await users.findOne({ emailId: 'eager@example.com' })).problemSolved.length };
  await lane.services({});
  await admin.del(`/problem/delete/${problem}`);
  const left = (name) => lane.db.collection(name).countDocuments({ problemId: lane.id(problem) });
  out.afterDeletingProblem = { submissionsLeft: await left('submissions'), videoRecordsLeft: await left('solutionvideos'), usersStillListingIt: await users.countDocuments({ problemSolved: lane.id(problem) }), cloudinaryDeletes: (await lane.services()).videoCalls.filter((c) => c.includes('destroy')).length };

  const swapped = await admin.post('/user/admin/register', { firstName: 'Helper', emailId: 'helper@example.com', password: 'Abcdef1!' });
  out.adminRegisters = { status: swapped.status, cookieNowBelongsTo: JSON.parse(Buffer.from(admin.token.split('.')[1], 'base64url')).emailId };

  // The AI tutor: what the model receives, then what a refused call does.
  const chatter = await lane.visitor('Chatter');
  const question = { messages: [{ role: 'user', parts: [{ text: 'Hello' }] }], title: 'Add Two Numbers', description: 'Print the sum.', testCases: [{ input: '2 3', output: '5' }], startCode: [{ language: 'java', initialCode: '// start here' }] };
  await lane.services({});
  await chatter.post('/ai/chat', question);
  const { prompts } = await lane.services();
  out.prompt = { model: prompts[0].path, lines: prompts[0].body.systemInstruction.parts[0].text.split('\n').filter((l) => /^\[(EXAMPLES|startCode)\]/.test(l)) };
  await lane.services({ mode: 'refuse' });
  const refused = await chatter.post('/ai/chat', question);
  await sleep(300);
  out.aiRefuses = { chat: brief(refused), nextRequestByAnyone: (await chatter.get('/user/check')).status, serverRunning: !lane.children.api.gone };
  if (lane.children.api.gone) await lane.startApi();

  // Redis disappears for a moment.
  await lane.stop('redis');
  await sleep(500);
  out.redisDrops = { serverRunning: !lane.children.api.gone };
  if (out.redisDrops.serverRunning) {
    let answered = false;
    const waiting = chatter.get('/user/check').then((r) => ((answered = true), r));
    await sleep(2000);
    out.redisDrops.answeredWhileDown = answered;
    await lane.startRedis();
    out.redisDrops.onceRedisIsBack = (await waiting).status;
  } else {
    out.redisDrops.nextRequestByAnyone = (await chatter.get('/user/check')).status;
    await lane.startRedis();
    await lane.startApi();
  }
  return out;
}

/** MongoDB stops while the server runs, and Redis is missing at start. Slow, so it has its own lane. */
export async function probeOutages(lane) {
  const visitor = await lane.visitor('Waiting');
  await lane.stop('mongo');
  const reply = await visitor.get('/user/check');
  const out = { mongoStops: { ...brief(reply), waitedSeconds: Math.round(reply.ms / 1000) } };
  await lane.stop('api');
  await lane.stop('redis');
  await lane.startMongo();
  await lane.startApi({ ms: 4000, mustListen: false });
  out.redisMissingAtStart = { processRunning: !lane.children.api.gone, listening: (await visitor.get('/user/check')).status !== 0, log: lane.children.api.log.split('\n').find((l) => l.startsWith('Error')) };
  return out;
}
