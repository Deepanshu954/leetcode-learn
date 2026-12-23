import { createHash, createHmac } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import results from '../../experiments/results.json';
import { requestAsCommitted, requestWithFix, GREETING, type Message } from './chat';
import { hex, hmacSha256, sha1Hex, sha256 } from './hash';
import { formRules, passes, serverRules } from './password';
import { poll } from './polling';
import { signUpload } from './signature';
import { check, forge, sign, type World } from './token';
import { clash } from './uniqueIndex';
import { asCommitted, withFixes, type StatusId } from './verdict';

const { asCommitted: seen, withFixes: seenFixed } = results;

describe('hashes agree with Node', () => {
  const texts = ['', 'abc', 'a'.repeat(55), 'a'.repeat(56), 'a'.repeat(64), 'ünïcödé '.repeat(40)];
  it.each(texts)('sha256, sha1 and hmac of %j', (text) => {
    expect(hex(sha256(new TextEncoder().encode(text)))).toBe(createHash('sha256').update(text).digest('hex'));
    expect(sha1Hex(text)).toBe(createHash('sha1').update(text).digest('hex'));
    for (const key of ['k', 'long key '.repeat(12)]) expect(hex(hmacSha256(key, text))).toBe(createHmac('sha256', key).update(text).digest('hex'));
  });
});

describe('login token', () => {
  const payload = { _id: '64a1', role: 'user', iat: 1767225600, exp: 1767229200 };

  it('is byte for byte what jsonwebtoken 9.0.2 produces', () => {
    expect(sign(payload, 'demo-key')).toBe('eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJfaWQiOiI2NGExIiwicm9sZSI6InVzZXIiLCJpYXQiOjE3NjcyMjU2MDAsImV4cCI6MTc2NzIyOTIwMH0.dyCUGpTU7F7jeNPFJfjCM5YJsfEL4r9ecoFTdooujFo');
  });

  const token = sign(payload, 'demo-key');
  const world: World = { key: 'demo-key', now: payload.iat + 60, accounts: { '64a1': 'user' }, loggedOut: {} };
  const last = (...args: Parameters<typeof check>) => check(...args).at(-1)!;

  it('passes, and fails in the order and with the messages the experiments recorded', () => {
    expect(check(token, world, 'user').every((c) => c.ok)).toBe(true);
    expect(last(null, world, 'user').error).toBe('Token is not present');
    expect(last(forge(token, { role: 'admin' }), world, 'admin')).toMatchObject({ ok: false, error: 'invalid signature' });
    expect(last(token, { ...world, now: payload.exp }, 'user')).toMatchObject({ ok: false, error: 'jwt expired' });
    expect(last(token, { ...world, accounts: {} }, 'user').error).toBe("USer Doesn't Exist");
    expect(`Error: ${last(token, { ...world, loggedOut: { [token]: payload.exp } }, 'user').error}`).toBe(seen.logout.oldTokenAgain.message);
  });

  it('lets a demoted admin in, as the project does', () => {
    const admin = sign({ ...payload, role: 'admin' }, 'demo-key');
    expect(check(admin, world, 'admin').every((c) => c.ok)).toBe(true);
    expect(seen.demotedAdmin.status).toBe(200);
  });
});

describe('verdicts match what the running project stored', () => {
  it.each(seen.verdicts.map((v, i) => [v.program, v, seenFixed.verdicts[i]] as const))('%s', (_, committed, fixed) => {
    const id = committed.judgeId as StatusId;
    expect(asCommitted([id, id, id])).toMatchObject({ status: committed.stored, solved: committed.solved });
    expect(withFixes([id, id, id])).toMatchObject({ status: fixed.stored, solved: fixed.solved });
  });
});

describe('polling model stays within one request of the measurement', () => {
  it.each(seen.polling.map((p, i) => [p.roundTripMs, p, seenFixed.polling[i]] as const))('%i ms round trip', (_, committed, fixed) => {
    const model = (waitMs: number) => poll({ busyMs: committed.judgeBusyMs, roundTripMs: committed.roundTripMs, waitMs }).sentAt.length;
    expect(Math.abs(model(0) - committed.statusRequests)).toBeLessThanOrEqual(1);
    expect(Math.abs(model(1000) - fixed.statusRequests)).toBeLessThanOrEqual(1);
  });
});

describe('password rules', () => {
  // Answers of validator 13.15.0, the version in the project's lock file.
  it.each([['password1', false], ['Password1', false], ['Password1!', true], ['Pass1!', false], ['PASSWORD1!', false], ['Abcdef 1', true], ['Abcdefg1_', true], ['Abcdefg1€', false]])('%s', (password, strong) => {
    expect(passes(serverRules(password))).toBe(strong);
  });
  it('password1 satisfies the form and not the server', () => {
    expect(passes(formRules('password1'))).toBe(true);
    expect(seen.signIn.weakPassword.status).toBe(400);
  });
});

describe('upload signature', () => {
  it('is what cloudinary 2.7.0 returns for the same input', () => {
    expect(signUpload({ timestamp: 1767225600, public_id: 'leetcode-solutions/64b0/64a1_1767225600' }, 'demo-secret')).toBe('f26d52e5882eefde1a6bb190c00d3785057fd3c5');
  });
});

describe('unique index on a list', () => {
  it('stops the second sign-up and the second solver, as recorded', () => {
    expect(clash([{ name: 'First', solved: [] }], { name: 'Second', solved: [] })).toBe('undefined');
    expect(seen.secondSignUp.message).toContain('dup key: { problemSolved: undefined }');
    expect(clash([{ name: 'First', solved: ['two-sum'] }, { name: 'Second', solved: [] }], { name: 'Second', solved: ['two-sum'] })).toBe('two-sum');
    expect(seen.secondSolver.status).toBe(500);
    expect(clash([{ name: 'First', solved: ['two-sum'] }], { name: 'Second', solved: [] })).toBeNull();
  });
});

describe('chat requests', () => {
  const play = (request: typeof requestAsCommitted) => {
    let shown: Message[] = [...GREETING];
    return ['Is a hash map useful here?', 'What about negatives?'].map((question, i) => {
      const body = request(shown, question);
      shown = [...shown, { role: 'user', text: question }, { role: 'model', text: `Reply ${i + 1}` }];
      return body.map((m) => `${m.role}: ${m.text}`);
    });
  };
  it('are what the browser sent', () => {
    expect(play(requestAsCommitted)).toEqual(seen.page.chatRequests);
    expect(play(requestWithFix)).toEqual(seenFixed.page.chatRequests);
  });
});
