import { LANES, call, reply } from './blocks';
import { FIXES } from './fixes';
import type { Lane, Message } from './types';

export interface Change {
  change: string;
  why: string;
  cost: string;
  effort: 'An hour' | 'A day' | 'A week';
}

const newLines = FIXES.flatMap((f) => f.edits).reduce((sum, e) => sum + e.with.split('\n').length, 0);

const worker: Lane = { id: 'worker', name: 'Worker' };

export const NOW: { lanes: Lane[]; messages: Message[] } = {
  lanes: [LANES.browser, LANES.api, LANES.judge, LANES.mongo],
  messages: [
    call('browser', 'api', 'Submit'),
    call('api', 'mongo', 'save as pending'),
    call('api', 'judge', 'code and tests'),
    call('api', 'judge', 'finished? finished? finished?'),
    reply('judge', 'api', 'results'),
    call('api', 'mongo', 'verdict'),
    reply('api', 'browser', 'verdict, seconds later'),
  ],
};

export const LATER: { lanes: Lane[]; messages: Message[] } = {
  lanes: [LANES.browser, LANES.api, LANES.redis, worker, LANES.judge, LANES.mongo],
  messages: [
    call('browser', 'api', 'Submit'),
    call('api', 'mongo', 'save as pending'),
    call('api', 'redis', 'add to the queue'),
    reply('api', 'browser', 'received, at once'),
    call('worker', 'redis', 'next one, please'),
    call('worker', 'judge', 'code and tests, then ask once a second'),
    call('worker', 'mongo', 'verdict'),
    call('browser', 'api', 'is mine ready?'),
    reply('api', 'browser', 'verdict'),
  ],
};

export const FIRST: Change[] = [
  { change: 'Repair the ten bugs in the bug lab', why: 'Two of them stop the API, one stops everybody but the first user from signing up', cost: `${newLines} new lines in all, each shown and tested in this guide`, effort: 'An hour' },
  { change: 'Give the cookie `HttpOnly`, `Secure` and `SameSite`', why: 'A script on the page can no longer take the login', cost: 'Development over plain HTTP needs an exception for `Secure`', effort: 'An hour' },
  { change: 'Limit submissions and questions per person', why: 'One person can use up everybody’s quota', cost: 'A counter in Redis, and a friendly message for “too many”', effort: 'A day' },
  { change: 'Send solutions only after the problem is solved', why: 'The page already promises it', cost: 'One extra check when a problem is opened', effort: 'An hour' },
  { change: 'Let errors reach one handler', why: 'Clear messages for people, details for the log, and 503 when a service is down', cost: 'Touching every controller once', effort: 'A day' },
];

export const NEXT: Change[] = [
  { change: 'Judge in the background', why: 'Submit answers at once, a restart loses nothing, and a rush becomes a queue instead of an outage', cost: 'A worker process to run, and a page that asks for the result', effort: 'A week' },
  { change: 'Cache the problem list in Redis', why: 'It is read on every visit and changes rarely. The README already says it is cached', cost: 'The entry must be deleted whenever a problem changes', effort: 'A day' },
  { change: 'Load the problem list in pages', why: 'Today every visit loads every problem', cost: 'The filters move from the page to the database', effort: 'A day' },
  { change: 'One schema for page and server', why: '`explanation` and `explaination` could never have drifted apart', cost: 'A shared folder, and Zod on the server too', effort: 'A day' },
  { change: 'Tests for the verdict and the login', why: 'The project has none. A handful would have caught most of the ten bugs', cost: 'A stand-in for the judge, like the one in this guide’s experiments', effort: 'A week' },
];

export const LEAVE: { what: string; why: string }[] = [
  { what: 'Judge0', why: 'Running your own sandbox is a project of its own. Keep buying it.' },
  { what: 'MongoDB', why: 'The data fits. Moving to another database would fix none of the known bugs.' },
  { what: 'One API process', why: 'It spends its time waiting. Splitting it into services would add work and solve nothing yet.' },
  { what: 'Direct video uploads', why: 'Already the best way to do it.' },
];
