import results from '../../experiments/results.json';
import { be } from '../lib/source';
import { LANES, call, code, links, list, reply, sample, sequence, table, text } from './blocks';
import type { Doc } from './types';

const seen = results.asCommitted;
const fixed = results.withFixes;

export const database: Doc = {
  id: 'database',
  title: 'Database',
  lead: 'Four collections in MongoDB. The design question for each piece of data is the same: put it inside, or point to it?',
  sections: [
    {
      title: 'The four collections',
      blocks: [
        {
          type: 'schema',
          collections: [
            {
              name: 'users',
              file: be('Models/user.js', 4, 52),
              fields: [
                { name: 'firstName', type: 'string', note: '3 to 20 characters' },
                { name: 'emailId', type: 'string', note: 'lowercase, cannot be changed' },
                { name: 'password', type: 'string', note: 'the bcrypt hash' },
                { name: 'role', type: '"user" or "admin"' },
                { name: 'problemSolved', type: 'list of ids', note: 'points to problems' },
              ],
              indexes: ['emailId, unique', 'problemSolved, unique'],
            },
            {
              name: 'problems',
              file: be('Models/problem.js', 4, 80),
              fields: [
                { name: 'title, description', type: 'string' },
                { name: 'difficulty', type: 'easy, medium, hard' },
                { name: 'tags', type: 'one word', note: 'array, linkedlist, graph, tree, dp' },
                { name: 'visibleTestCases', type: 'list', note: 'input, output, explaination' },
                { name: 'hiddenTestCases', type: 'list', note: 'input, output' },
                { name: 'startCode', type: 'list', note: 'language, initialCode' },
                { name: 'referenceSolution', type: 'list', note: 'language, completeCode' },
                { name: 'problemCreator', type: 'id', note: 'points to a user' },
              ],
              indexes: [],
            },
            {
              name: 'submissions',
              file: be('Models/submission.js', 4, 58),
              fields: [
                { name: 'userId, problemId', type: 'id', note: 'point to a user and a problem' },
                { name: 'code, language', type: 'string' },
                { name: 'status', type: 'pending, accepted, wrong, error' },
                { name: 'runtime', type: 'number', note: 'seconds, although the comment says ms' },
                { name: 'memory', type: 'number', note: 'kilobytes' },
                { name: 'testCasesPassed, testCasesTotal', type: 'number' },
                { name: 'errorMessage', type: 'string' },
              ],
              indexes: ['userId + problemId'],
            },
            {
              name: 'solutionvideos',
              file: be('Models/solutionVideo.js', 4, 36),
              fields: [
                { name: 'problemId, userId', type: 'id', note: 'point to a problem and an admin' },
                { name: 'cloudinaryPublicId', type: 'string', note: 'the name at Cloudinary' },
                { name: 'secureUrl, thumbnailUrl', type: 'string' },
                { name: 'duration', type: 'number', note: 'seconds' },
              ],
              indexes: ['cloudinaryPublicId, unique'],
            },
          ],
        },
      ],
    },
    {
      title: 'Inside, or pointing to it',
      blocks: [
        text('**Inside.** Test cases, starter code and solutions live inside the problem. They belong to exactly one problem, are always read with it, and there are only a few of them. One read fetches everything, with no joins.'),
        text('**Pointing.** Submissions live in their own collection and point to a user and a problem. Their number has no limit, and a MongoDB document may not grow beyond 16 MB. They are also searched on their own: “my attempts at this problem”.'),
        text('**In between.** The solved list lives inside the user. It is bounded by the number of problems, and the home page needs all of it at once. `populate` turns the ids into titles.'),
      ],
      beside: [code(be('controllers/userProblem.js', 209, 212)), code(be('Models/submission.js', 57, 58))],
    },
    {
      title: 'The index that allows one user',
      blocks: [
        text('Someone wanted “no problem twice in one user’s list” and wrote `unique: true`. That is not what a unique index means. It compares **different users** with each other: no two of them may share an entry.'),
        text('MongoDB indexes a list by making one entry per element, and an empty list still gets one entry, `undefined`. A new user has an empty list, so the second new user clashes with the first.'),
        table(
          ['On a fresh database', 'Result'],
          [
            ['Second person signs up', `${seen.secondSignUp.status}, duplicate key \`problemSolved: undefined\``],
            ['Second person solves a problem someone has solved', `${seen.secondSolver.status}, although the submission is stored as ${seen.secondSolver.stored[0]}`],
          ],
          'Observed. On a database that already holds two such users, MongoDB cannot build the index and says nothing, so the bug stays hidden.',
        ),
        links('/demos/index', '/lab'),
      ],
      beside: [code(be('Models/user.js', 35, 43))],
    },
    {
      title: 'What is left behind',
      blocks: [
        text('When a user deletes their account, a hook removes their submissions. Deleting a problem has no such hook.'),
        table(
          ['Delete', 'Also removed', 'Stays'],
          [
            ['A user', 'Their submissions', 'Problems and videos they created'],
            ['A problem', 'Nothing', 'Its submissions, its video record, the video at Cloudinary, its id in everyone’s solved list'],
            ['A video', 'The file at Cloudinary', 'Nothing'],
          ],
        ),
        text('MongoDB does not check that an id points to something that exists. Keeping the links intact is the application’s job.'),
      ],
      beside: [code(be('Models/user.js', 54, 58), 'Runs after `findByIdAndDelete`.'), code(be('controllers/userProblem.js', 148, 152))],
    },
  ],
};

export const login: Doc = {
  id: 'login',
  title: 'Login and logout',
  lead: 'A signed token in a cookie says who you are. Redis remembers the tokens that should no longer count.',
  sections: [
    {
      title: 'The token',
      blocks: [
        text('After a successful login the API creates a JSON Web Token: a small piece of JSON with your id, address and role, a time limit of one hour, and a signature made with a secret key. Anyone can read it. Only the holder of the key can make one.'),
        text('That is why the API needs no list of active sessions. It checks the signature and believes the content.'),
      ],
      beside: [code(be('controllers/userAuthent.js', 59, 64)), links('/demos/token')],
    },
    {
      title: 'The cookie',
      blocks: [
        text('The token travels in a cookie, so the browser sends it with every request by itself. The cookie is set with a lifetime and nothing else:'),
        table(
          ['Missing setting', 'What it would do'],
          [
            ['`HttpOnly`', 'Hide the token from scripts. Without it, any script running on the page can read `document.cookie` and take the login.'],
            ['`Secure`', 'Send the cookie only over HTTPS.'],
            ['`SameSite`', 'Say when other sites may trigger requests with this cookie. Chrome and Edge assume a safe value when it is missing; not every browser does.'],
          ],
        ),
      ],
      beside: [sample('Observed after signing up', `Set-Cookie: ${seen.cookie}`)],
    },
    {
      title: 'Checked on every request',
      blocks: [
        sequence(
          'The checks behind every signed-in request',
          [LANES.browser, LANES.api, LANES.mongo, LANES.redis],
          [
            call('browser', 'api', 'any request, with the cookie'),
            call('api', 'api', 'signature right? not expired?'),
            call('api', 'mongo', 'does this user exist?'),
            call('api', 'redis', 'was this token logged out?'),
            reply('api', 'browser', 'the answer, or 401'),
          ],
        ),
        text('The order costs a little: the slow question goes first. Asking Redis before MongoDB would reject a logged-out token without touching the database.'),
      ],
    },
    {
      title: 'Logging out',
      blocks: [
        text('A signature stays valid until the token expires. Deleting the cookie would not stop a copy of the token. So logging out writes the token into Redis under the key `token:<the token>`, and tells Redis to forget it at the second it would have expired anyway. The list can never grow beyond one hour of logouts.'),
        text(`Tried with a copied token after logging out: ${seen.logout.oldTokenAgain.status}, “${seen.logout.oldTokenAgain.message}”.`),
      ],
      beside: [code(be('controllers/userAuthent.js', 76, 91))],
    },
    {
      title: 'Admins',
      blocks: [
        list(
          'The role is copied into the token at login, and the admin guard reads it from there. Someone who loses the admin role in the database keeps it until the token expires.',
          'The first admin has to be made in the database. After that, admins can create accounts at `POST /user/admin/register`.',
          'That route also sets the cookie for the **new** account, so the admin who used it is now signed in as the person they just created.',
          'Hiding a link in the page protects nothing. The guards on the server do the protecting; the ones in `App.jsx` only save people from useless pages.',
        ),
      ],
      beside: [code(be('controllers/userAuthent.js', 104, 111)), code(be('middleware/adminMiddleware.js', 18, 24))],
    },
    {
      title: 'What login gives away',
      blocks: [
        table(
          ['Try', 'Reply'],
          [
            ['An address nobody has', `\`${seen.signIn.unknownEmail.message}\``],
            ['A real address, wrong password', `\`${seen.signIn.wrongPassword.message}\``],
          ],
          'Two different replies tell a stranger which addresses have an account.',
        ),
        text('The address is also passed to the database unchecked. Sent as `{ "$gt": "" }` instead of text, it means “any address”, and the database returns the first user. The password still has to match, so this is a crack rather than an open door. Checking that the value is text closes it.'),
        text('And one thing login forgets to say: the reply has no role in it. An admin sees no Admin link until the page is refreshed, because only `GET /user/check` includes the role.'),
      ],
      beside: [code(be('controllers/userAuthent.js', 42, 57))],
    },
  ],
};

export const judging: Doc = {
  id: 'judging',
  title: 'Judging',
  lead: 'How a program becomes a verdict: one batch out, many questions, and a loop that adds up the answers.',
  sections: [
    {
      title: 'A program, not a function',
      blocks: [
        text('On leetcode.com you write one function. Here you write a whole program: it reads the test’s input from standard input and prints its answer. Judge0 runs the program once per test and compares what it printed with the expected output.'),
        text('That keeps the project simple, because the same few lines work for every problem and every language. The price is paid by the user, who has to write the code that reads the input.'),
      ],
      beside: [sample('A complete JavaScript solution', 'const [a, b] = require("fs")\n  .readFileSync(0, "utf8")\n  .trim().split(/\\s+/)\n  .map(Number);\nconsole.log(a + b);')],
    },
    {
      title: 'Three languages, three spellings',
      blocks: [
        table(
          ['Button', 'Sent by the page', 'Stored', 'Judge0 number', 'Runs with'],
          [
            ['JavaScript', '`javascript`', '`javascript`', '63', 'Node.js 12.14.0'],
            ['Java', '`java`', '`java`', '62', 'OpenJDK 13.0.1'],
            ['C++', '`cpp`', '`c++`', '54', 'GCC 9.2.0'],
          ],
        ),
        text('The judge’s JavaScript is Node 12, from 2019. Newer syntax such as `a?.b` works in your browser and fails here.'),
      ],
      beside: [code(be('utils/problemUtility.js', 4, 12)), code(be('controllers/userSubmission.js', 21))],
    },
    {
      title: 'Send once, ask often',
      blocks: [
        sequence(
          'One submission with three hidden tests',
          [LANES.api, LANES.judge],
          [
            call('api', 'judge', 'POST batch: the code and 3 tests'),
            reply('judge', 'api', '3 tokens, at once'),
            call('api', 'judge', 'GET batch: finished?'),
            reply('judge', 'api', 'not yet'),
            call('api', 'judge', 'GET batch: finished?'),
            reply('judge', 'api', 'yes: 3 results'),
          ],
        ),
        text('Between two questions the code calls `waiting(1000)`. The function starts a timer and returns at once, so nothing waits. Every question to a hosted judge counts against its quota.'),
        table(
          ['One question takes', 'Questions as committed', 'With a wait that waits'],
          seen.polling.map((p, i) => [`${p.roundTripMs} ms`, String(p.statusRequests), String(fixed.polling[i].statusRequests)]),
          'Measured with a judge that needs 2 seconds.',
        ),
        links('/demos/polling'),
      ],
      beside: [code(be('utils/problemUtility.js', 43, 47)), code(be('utils/problemUtility.js', 64, 80))],
    },
    {
      title: 'From status to verdict',
      blocks: [
        text('Judge0 answers with a number per test. The loop turns the numbers into one word for the submission. Two of the words are swapped, and the compiler’s message is lost: it arrives in `compile_output`, while the code saves `stderr`.'),
        table(
          ['Program', 'Judge0 says', 'Stored', 'With the fixes'],
          seen.verdicts.map((v, i) => [v.program, `${v.judgeId}, ${v.judge}`, `\`${v.stored}\``, `\`${fixed.verdicts[i].stored}\`${fixed.verdicts[i].message ? `, ${fixed.verdicts[i].message}` : ''}`]),
          'Five real programs, submitted to the running project.',
        ),
        links('/demos/judge', '/lab'),
      ],
      beside: [code(be('controllers/userSubmission.js', 57, 77))],
    },
    {
      title: 'The limits',
      blocks: [
        list(
          '**Twenty tests.** Judge0 accepts 20 submissions per batch by default. A problem with 21 hidden tests can be saved, but nobody can submit to it: every attempt ends in a 500.',
          '**No deadline.** The loop runs until the judge is finished. If that never happens, the request never ends.',
          '**No limit per person.** Anyone signed in can press Submit as often as they like, and each press uses the shared quota.',
          '**Times are added up.** The run time is the sum over all passed tests, in seconds, so a problem with more tests looks slower.',
        ),
      ],
      beside: [code(be('controllers/userSubmission.js', 63, 67))],
    },
  ],
};
