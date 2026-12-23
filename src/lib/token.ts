import { base64url, hmacSha256 } from './hash';

/** The login token of userAuthent.js and the checks of userMiddleware.js and adminMiddleware.js. */
export interface Payload {
  _id: string;
  emailId: string;
  role: 'user' | 'admin';
  iat: number;
  exp: number;
}

export const LIFETIME_SECONDS = 60 * 60;

/** jwt.sign(payload, key): HS256, exactly what the jsonwebtoken library produces. */
export function sign(payload: object, key: string): string {
  const body = `${base64url('{"alg":"HS256","typ":"JWT"}')}.${base64url(JSON.stringify(payload))}`;
  return `${body}.${base64url(hmacSha256(key, body))}`;
}

const readPayload = (part: string): Payload => JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(part.replaceAll('-', '+').replaceAll('_', '/')), (c) => c.charCodeAt(0))));

/** Changes the payload but keeps the old signature, as someone without the key would have to. */
export function forge(token: string, change: Partial<Payload>): string {
  const [head, body, signature] = token.split('.');
  return `${head}.${base64url(JSON.stringify({ ...readPayload(body), ...change }))}.${signature}`;
}

export interface World {
  key: string;
  /** Seconds since 1970, as in the token. */
  now: number;
  /** Role stored in MongoDB per user id; a missing id means the account was deleted. */
  accounts: Record<string, 'user' | 'admin' | undefined>;
  /** Keys in Redis with their expiry times. */
  loggedOut: Record<string, number>;
}

export interface Check {
  name: string;
  ok: boolean;
  /** Error text the project sends when this check fails. */
  error: string;
}

/** Runs the middleware's checks in the project's order and stops at the first failure. */
export function check(token: string | null, world: World, route: 'user' | 'admin'): Check[] {
  const done: Check[] = [];
  const step = (name: string, ok: boolean, error: string) => {
    done.push({ name, ok, error });
    return ok;
  };
  if (!step('The cookie holds a token', token !== null, route === 'admin' ? 'Token is not persent' : 'Token is not present')) return done;
  const [head, body, signature] = token!.split('.');
  if (!step('The signature matches', base64url(hmacSha256(world.key, `${head}.${body}`)) === signature, 'invalid signature')) return done;
  const payload = readPayload(body);
  if (!step('It has not expired', world.now < payload.exp, 'jwt expired')) return done;
  const role = world.accounts[payload._id];
  if (route === 'admin' && !step('The token says role: admin', payload.role === 'admin', 'Invalid Token')) return done;
  if (!step('The account exists in MongoDB', role !== undefined, route === 'admin' ? "User Doesn't Exist" : "USer Doesn't Exist")) return done;
  step('Redis has no record of a logout', !((world.loggedOut[token!] ?? 0) > world.now), 'Invalid Token');
  return done;
}
