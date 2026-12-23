import results from '../../experiments/results.json';
import { be, fe } from '../lib/source';
import { code, links, list, sample, table, text } from './blocks';
import type { Doc } from './types';

const seen = results.asCommitted;

const problem: Doc = {
  id: 'problem',
  title: 'The problem to solve',
  lead: 'People who practise coding problems need to know, within seconds, whether their program is right.',
  sections: [
    {
      title: 'What makes it hard',
      blocks: [
        text('A list of problems is an ordinary website. The hard part is the button that says Submit: a stranger’s program has to be compiled, run and judged, safely, fairly and quickly.'),
        list(
          '**Safely.** The program may try to read files, use the network or never stop.',
          '**Fairly.** The tests must be hidden, or the answer can be made to fit them.',
          '**Quickly.** People wait for the verdict with their eyes on the screen.',
        ),
        text('This project’s answer is to buy the hard part. Judge0 runs the code; the project keeps the problems, the people and the results.'),
      ],
    },
    {
      title: 'Who uses it',
      blocks: [
        table(
          ['Who', 'Wants to'],
          [
            ['Someone practising', 'Find a problem, solve it, see why a solution fails, get a hint'],
            ['An admin', 'Add problems that really can be solved, remove bad ones, attach a video'],
            ['The owner', 'Keep the running costs of three outside services under control'],
          ],
        ),
      ],
    },
    {
      title: 'In scope, out of scope',
      blocks: [
        table(
          ['In', 'Out'],
          [
            ['Single problems with hidden tests', 'Contests, rankings and time limits per contest'],
            ['Three languages', 'Any language Judge0 knows'],
            ['One account per person, two roles', 'Teams, classes, sign-in with Google'],
            ['Hints from an AI', 'Discussion between users'],
          ],
          'The right column is not in the project, and nothing suggests it was planned.',
        ),
      ],
    },
  ],
};

const requirements: Doc = {
  id: 'requirements',
  title: 'What it must do',
  lead: 'The functions of the project, each with the verdict it earns today.',
  sections: [
    {
      title: 'For everyone',
      blocks: [
        table(
          ['A person can…', 'Verdict', 'How'],
          [
            ['sign up', 'Half right', 'Works. On a fresh database only for the first person'],
            ['log in and out', 'Accepted', 'Token in a cookie, logged-out tokens in Redis'],
            ['browse and filter problems', 'Accepted', 'The whole list is loaded, the page filters it'],
            ['read a problem with examples', 'Half right', 'The explanation line under each example stays empty'],
            ['write code in three languages', 'Half right', 'Works, but changing the language deletes the code'],
            ['run it against the examples', 'Accepted', 'Each test with input, expected and actual output'],
            ['submit it against hidden tests', 'Accepted', 'All tests in one batch'],
            ['learn why it failed', 'Wrong answer', 'The page shows a cross and a count'],
            ['see which problems are solved', 'Wrong answer', 'Every judged submission counts as solved'],
            ['look at earlier submissions', 'Half right', 'A table with the code, but a blank page when there are none'],
            ['ask for a hint', 'Half right', 'The tutor answers the previous message'],
            ['watch an explanation', 'Accepted', 'If an admin has uploaded a video'],
            ['delete the account', 'Not built', 'The route exists; no button leads to it'],
          ],
        ),
      ],
    },
    {
      title: 'For admins',
      blocks: [
        table(
          ['An admin can…', 'Verdict', 'How'],
          [
            ['create a problem', 'Wrong answer', 'The API can, the form cannot: one field has a different name'],
            ['be sure the problem is solvable', 'Half right', 'The solutions are run first, but only on the visible tests'],
            ['change a problem', 'Not built', 'A route, no page. It wants the whole problem, not only the change'],
            ['delete a problem', 'Accepted', 'Its submissions and video stay behind'],
            ['add and remove a video', 'Accepted', 'One admin uploads, any admin can delete'],
          ],
        ),
        links('/docs/readme', '/docs/issues'),
      ],
    },
  ],
};

const qualities: Doc = {
  id: 'qualities',
  title: 'How well it must do it',
  lead: 'Safety, speed and staying up: what the design gives, and what it leaves open.',
  sections: [
    {
      title: 'Safe',
      blocks: [
        table(
          ['Question', 'Verdict', 'Evidence'],
          [
            ['Can submitted code harm the server?', 'Accepted', 'It never runs there'],
            ['Are passwords stored safely?', 'Accepted', 'As bcrypt hashes with cost 10'],
            ['Are the hidden tests hidden?', 'Accepted', 'They are left out of the reply, and Submit returns only counts'],
            ['Are the solutions hidden until solved?', 'Wrong answer', `All ${seen.problemReply.referenceSolutions} are sent at once`],
            ['Can a stolen token be stopped?', 'Half right', 'By logging out with it. Not from the server’s side'],
            ['Is the token hard to steal?', 'Wrong answer', 'Any script on the page can read it'],
            ['Does taking away the admin role work?', 'Wrong answer', 'Only after the token expires'],
            ['Is there a limit on requests?', 'Not built', 'Not on login, submissions or the tutor'],
          ],
        ),
      ],
    },
    {
      title: 'Staying up',
      blocks: [
        table(
          ['When this fails', 'Verdict', 'What happens'],
          [
            ['Gemini', 'Runtime error', 'The API process ends'],
            ['Redis', 'Runtime error', 'The API process ends'],
            ['MongoDB', 'Half right', `Each request waits ${seen.mongoStops.waitedSeconds} s, then says “not signed in”. Recovers by itself`],
            ['Judge0', 'Half right', 'Run and Submit fail. Reading problems still works'],
            ['Cloudinary', 'Accepted', 'Only videos are affected'],
          ],
        ),
        text('The two services that matter least to someone solving a problem, the tutor and the logout list, are the two that can stop everything. An optional part should never be able to do that.'),
        links('/lab', '/architecture'),
      ],
    },
    {
      title: 'Fast',
      blocks: [
        text('A verdict takes as long as the judge needs, plus the round trips. Nothing in the API is slow by itself: a login check is one lookup by id and one key in Redis.'),
        text('Two things will get slower as the project grows. The problem list has no pages, so it grows with every problem. And every submission holds a connection open until its verdict is there.'),
      ],
    },
    {
      title: 'Usable',
      blocks: [
        list(
          `In light mode, problem titles have a contrast of ${seen.page.titleContrastOnBlack.light} to 1. Readable text needs at least 4.5 to 1.`,
          `On a phone 390 pixels wide, the problem and the editor get ${seen.page.panelsOnA390pxPhone[0]} pixels each.`,
          'Most failures are silent. The table under [Frontend](/docs/frontend) lists eight of them.',
        ),
      ],
    },
  ],
};

// Assumptions for the estimate. They are chosen, not measured.
const daily = 2000;
const runs = 10;
const submits = 5;
const batches = daily * (runs + submits);
const averagePerSecond = batches / 86_400;
const peak = averagePerSecond * 5;
const unpaced = seen.polling[1].statusRequests;
const paced = results.withFixes.polling[1].statusRequests;
const thousands = (n: number) => n.toLocaleString('en');

const capacity: Doc = {
  id: 'capacity',
  title: 'How much is it?',
  lead: 'A rough estimate for 2,000 people a day. It shows which part would give in first.',
  sections: [
    {
      title: 'Assumptions',
      blocks: [
        text('These numbers are chosen to have something to calculate with. The project has no published traffic.'),
        table(
          ['Assumption', 'Value'],
          [
            ['People practising per day', thousands(daily)],
            ['Runs per person', String(runs)],
            ['Submissions per person', String(submits)],
            ['Busiest hour compared with the average', '5 times'],
            ['Time the judge needs', '2 seconds'],
            ['Size of a stored submission', '2 kB'],
          ],
        ),
      ],
    },
    {
      title: 'The estimate',
      blocks: [
        table(
          ['Result', 'Calculation', 'Value'],
          [
            ['Judge batches per day', `${thousands(daily)} × (${runs} + ${submits})`, thousands(batches)],
            ['Batches per second, on average', `${thousands(batches)} ÷ 86,400`, averagePerSecond.toFixed(2)],
            ['Batches per second, at the peak', `${averagePerSecond.toFixed(2)} × 5`, peak.toFixed(1)],
            ['Requests waiting at the same time', `${peak.toFixed(1)} × 2 s`, (peak * 2).toFixed(1)],
            ['Questions to the judge per day, as committed', `${thousands(batches)} × ${unpaced}`, thousands(batches * unpaced)],
            ['The same with a working wait', `${thousands(batches)} × ${paced}`, thousands(batches * paced)],
            ['New submissions stored per year', `${thousands(daily * submits)} × 365 × 2 kB`, `${((daily * submits * 365 * 2) / 1e6).toFixed(1)} GB`],
          ],
          `The numbers of questions per batch, ${unpaced} and ${paced}, were measured with 100 ms per question.`,
        ),
      ],
    },
    {
      title: 'What follows',
      blocks: [
        list(
          '**The judge’s quota goes first.** Not the database, not the API. Fixing the wait divides the questions by about seven.',
          '**One API process is enough.** A handful of open requests is nothing for Node, because it only waits.',
          '**Storage is no concern.** A few gigabytes a year fit on the smallest database.',
          '**A contest would change the picture.** If all 2,000 people press Submit in the same minute, 33 batches arrive per second. That needs a queue.',
        ),
        links('/build/compare', '/questions/14'),
      ],
    },
  ],
};

const api: Doc = {
  id: 'api',
  title: 'The API',
  lead: '19 routes in five groups. Two are open, ten need a login, seven need an admin.',
  sections: [
    {
      title: 'Accounts',
      blocks: [
        table(
          ['Route', 'Who', 'Does', 'Answers'],
          [
            ['`POST /user/register`', 'Anyone', 'Creates a user and signs them in', '201 and the cookie'],
            ['`POST /user/login`', 'Anyone', 'Checks the password', '201 and the cookie'],
            ['`GET /user/check`', 'Signed in', 'Says who you are', '200 with name, address, id and role'],
            ['`POST /user/logout`', 'Signed in', 'Blocks the token', '200'],
            ['`DELETE /user/deleteProfile`', 'Signed in', 'Deletes the account and its submissions', '200'],
            ['`POST /user/admin/register`', 'Admin', 'Creates an account with any role', '201'],
          ],
        ),
      ],
    },
    {
      title: 'Problems',
      blocks: [
        table(
          ['Route', 'Who', 'Does', 'Answers'],
          [
            ['`GET /problem/getAllProblem`', 'Signed in', 'Title, difficulty and topic of every problem', '200, or 404 if there are none'],
            ['`GET /problem/problemById/:id`', 'Signed in', 'One problem without its hidden tests', '200'],
            ['`GET /problem/problemSolvedByUser`', 'Signed in', 'The solved list, with titles', '200'],
            ['`GET /problem/submittedProblem/:pid`', 'Signed in', 'Your submissions for one problem', '200 with a list, or with a sentence'],
            ['`POST /problem/create`', 'Admin', 'Runs the solutions, then saves', '201'],
            ['`PUT /problem/update/:id`', 'Admin', 'The same checks, then replaces the fields', '200 with the problem'],
            ['`DELETE /problem/delete/:id`', 'Admin', 'Deletes the problem only', '200'],
          ],
        ),
      ],
    },
    {
      title: 'Code, tutor and videos',
      blocks: [
        table(
          ['Route', 'Who', 'Does', 'Answers'],
          [
            ['`POST /submission/run/:id`', 'Signed in', 'Visible tests, nothing stored', '201 with every result'],
            ['`POST /submission/submit/:id`', 'Signed in', 'Hidden tests, stored', '201 with the counts'],
            ['`POST /ai/chat`', 'Signed in', 'Passes the chat to Gemini', '201 with the answer'],
            ['`GET /video/create/:problemId`', 'Admin', 'Signs one upload', '200 with the signature'],
            ['`POST /video/save`', 'Admin', 'Stores where the video is', '201'],
            ['`DELETE /video/delete/:problemId`', 'Admin', 'Deletes record and file', '200'],
          ],
        ),
      ],
    },
    {
      title: 'What a reviewer would say',
      blocks: [
        list(
          '**Verbs in addresses.** `DELETE /problem/delete/:id` says it twice. `DELETE /problems/:id` is enough.',
          '**Mixed replies.** Some routes answer with JSON, some with a sentence. The page has to guess, and twice it guesses wrong.',
          '**Status codes.** An empty list is not a 404, and a database outage is not a 401.',
          '**Too much is accepted.** `register` and `create` pass the whole request body to the database. Mongoose drops unknown fields, but known ones such as `problemSolved` get through.',
        ),
      ],
      beside: [
        code(be('routes/problemCreator.js', 17, 28)),
        sample('Submit, request and reply', 'POST /submission/submit/64b0…\nCookie: token=eyJhbGci…\n{ "code": "…", "language": "cpp" }\n\n201 Created\n{\n  "accepted": true,\n  "totalTestCases": 3,\n  "passedTestCases": 3,\n  "runtime": 0.095,\n  "memory": 1024\n}'),
      ],
    },
  ],
};

const data: Doc = {
  id: 'data',
  title: 'How the data is used',
  lead: 'A data model is good when the most common questions are cheap. These are the questions.',
  sections: [
    {
      title: 'The questions',
      blocks: [
        table(
          ['Question', 'How often', 'Answered by', 'Cost'],
          [
            ['Who is this?', 'Every request', '`users`, by id', 'One lookup'],
            ['Was this token logged out?', 'Every request', 'Redis, by key', 'One lookup'],
            ['Which problems are there?', 'Every visit to the home page', '`problems`, no filter', 'Reads the whole collection'],
            ['Which have I solved?', 'Every visit to the home page', '`users`, then `problems` by ids', 'Two lookups'],
            ['What is this problem?', 'Opening a problem, changing the language', '`problems`, by id', 'One lookup'],
            ['Is there a video for it?', 'Opening a problem, changing the language', '`solutionvideos`, by problem', 'Reads the whole collection: no index on `problemId`'],
            ['What have I submitted here?', 'Opening the Submissions tab', '`submissions`, by user and problem', 'The one index made for a question'],
          ],
        ),
        links('/docs/database'),
      ],
    },
    {
      title: 'Three improvements',
      blocks: [
        list(
          '**An index on `solutionvideos.problemId`.** It is asked for on every problem page.',
          '**Pages for the problem list.** Fifty at a time, filtered by the database instead of the browser.',
          '**Newest submission first.** The history has no order. An index on user, problem and time would give one for free.',
        ),
      ],
      beside: [code(be('controllers/userProblem.js', 190, 199)), code(be('controllers/userProblem.js', 225))],
    },
  ],
};

const tradeoffs: Doc = {
  id: 'trade-offs',
  title: 'Trade-offs',
  lead: 'Each choice bought something and cost something. Knowing both is most of a design interview.',
  sections: [
    {
      title: 'The choices',
      blocks: [
        table(
          ['Choice', 'Instead of', 'Bought', 'Costs', 'Change it when'],
          [
            ['Judge0 as a service', 'Your own sandbox', 'Safety, and three languages for free', 'A quota, and a round trip per question', 'The bill is higher than a server'],
            ['Judging inside the request', 'A queue and workers', 'Simple code, no extra parts', 'Slow judge, slow page. If the connection drops, the result is only in the history', 'Many people submit at once'],
            ['A signed token', 'Sessions in a database', 'No session storage', 'Hard to take back, so Redis is needed after all', 'You need to end sessions from the server'],
            ['Redis for logouts', 'A TTL index in MongoDB', 'Speed, and entries that vanish', 'One more server that can fail', 'It stays the only use of Redis'],
            ['MongoDB', 'PostgreSQL', 'A problem is one document', 'Nobody checks that links point somewhere', 'Relations and reports matter more'],
            ['Uploads straight to Cloudinary', 'Uploads through the API', 'No large files on the server', 'Three steps that can stop halfway', 'Hardly ever'],
            ['Filtering in the browser', 'Filtering in the database', 'Instant filters, no code on the server', 'The whole list travels every time', 'The list passes a few hundred problems'],
            ['Whole programs', 'Functions with a hidden wrapper', 'The same code for every problem and language', 'Users write input parsing', 'The goal is to feel like leetcode.com'],
          ],
        ),
      ],
    },
    {
      title: 'One to look at twice',
      blocks: [
        text('The token was meant to avoid a lookup on every request. But the guard also loads the user from MongoDB and asks Redis, every time. That is two lookups, one more than a plain session would need.'),
        text('Loading the user has a benefit: a deleted account stops working at once. Using the role from that same user would cost nothing extra and would close the gap for demoted admins.'),
        links('/questions/5', '/docs/login'),
      ],
      beside: [code(be('middleware/userMiddleware.js', 9, 25)), code(fe('Pages/Homepage.jsx', 46, 54), 'Filtering in the browser.')],
    },
  ],
};

export const DESIGN: Doc[] = [problem, requirements, qualities, capacity, api, data, tradeoffs];
