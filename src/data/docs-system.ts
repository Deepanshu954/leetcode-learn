import { be, fe, file } from '../lib/source';
import { code, links, list, ordered, sample, table, text } from './blocks';
import { PARTS, SERVICES } from './parts';
import type { Doc } from './types';

export const architecture: Doc = {
  id: 'architecture',
  title: 'Architecture',
  lead: 'Seven parts. One of them, the API, talks to all the others.',
  sections: [
    {
      title: 'The shape of it',
      blocks: [
        text('The browser runs a React app. Nearly everything it needs comes from one Express process, the API. The API keeps its data in MongoDB and hands three jobs to outside services: running submitted code, answering questions, and storing video.'),
        text('One line on the map goes around the API: videos travel straight from the admin’s browser to Cloudinary.'),
        { type: 'map', title: 'All seven parts', services: SERVICES },
      ],
    },
    {
      title: 'What each part is for',
      blocks: [
        table(
          ['Part', 'Job', 'What else could do it'],
          (['browser', 'api', ...SERVICES] as const).map((id) => [PARTS[id].name, PARTS[id].job, PARTS[id].instead]),
        ),
        text('Select any part on the [overview](/) to see its code and what happens when it is down.'),
      ],
    },
    {
      title: 'Two ways it runs',
      blocks: [
        table(
          ['', 'On your machine', 'Deployed'],
          [
            ['The web page', 'Vite’s development server, port 5173', 'Built files served by a reverse proxy'],
            ['Address of the API', '`http://localhost:3000`', '`/api` on the same address as the page'],
            ['Cross-origin rules', 'Needed: two ports are two origins', 'Not needed: one origin'],
            ['The login cookie', 'Shared, because cookies ignore the port', 'Belongs to the one address'],
          ],
        ),
        text('The README says the project is deployed on AWS EC2 behind a reverse proxy. The proxy’s configuration is not in the repository, but the code shows what it must do: serve the built page, and pass everything under `/api` to the Node process **without** that prefix, because no Express route starts with it.'),
      ],
      beside: [
        code(fe('utils/axiosClient.js', 3, 9), 'The one HTTP client. The production build sets `VITE_API_URL` to `/api`.'),
        code(be('index.js', 16, 21), 'Only the development address is allowed in. Behind the proxy this rule is never needed.'),
      ],
    },
    {
      title: 'Starting up',
      blocks: [
        text('The API connects to MongoDB and Redis at the same time and starts listening only when both are ready. That is a good rule: a server that cannot check a login should not accept requests.'),
        text('If one of them is missing, the error is printed and then nothing happens. The process stays alive without listening, so a process manager sees a healthy program and does not restart it. An explicit `process.exit(1)` in the `catch` would fix that.'),
        links('/docs/run', '/architecture'),
      ],
      beside: [code(be('index.js', 32, 45))],
    },
  ],
};

export const backend: Doc = {
  id: 'backend',
  title: 'Backend',
  lead: 'About 1,400 lines of JavaScript in four layers: routes, middleware, controllers and models.',
  sections: [
    {
      title: 'The folders',
      blocks: [
        table(
          ['Folder', 'Holds', 'Files'],
          [
            ['`config`', 'The two connections', '`db.js`, `redis.js`'],
            ['`routes`', 'Which address runs which function, and who may call it', 'Five routers with 19 routes'],
            ['`middleware`', 'The two guards', '`userMiddleware.js`, `adminMiddleware.js`'],
            ['`controllers`', 'What each route does', 'Accounts, problems, submissions, tutor, videos'],
            ['`Models`', 'The shape of the stored data', 'User, problem, submission, solution video'],
            ['`utils`', 'Helpers', 'The sign-up check and the Judge0 client'],
          ],
        ),
        text('The file names can mislead: `userProblem.js` is about problems, `userSubmission.js` about submissions, and `solveDoubt.js` is the AI tutor.'),
      ],
    },
    {
      title: 'The way of a request',
      blocks: [
        ordered(
          '**CORS** decides whether a page from another address may read the answer.',
          '**The body** is parsed as JSON. Express accepts up to 100 kB by default, which is plenty for a solution.',
          '**The cookies** are parsed, so that `req.cookies.token` exists.',
          '**The router** picks the route by the first part of the address.',
          '**A guard** checks the login and puts the user into `req.result`.',
          '**The controller** does the work and answers.',
        ),
      ],
      beside: [
        code(be('index.js', 16, 30)),
        code(be('routes/submit.js', 6, 7), 'A route reads like a sentence: address, guard, controller.'),
      ],
    },
    {
      title: 'Two guards',
      blocks: [
        text('Both guards do the same: read the token, check its signature and age, load the user, ask Redis whether the token was logged out. The admin guard adds one line, and that line trusts the role written in the token.'),
        text('The two files are almost copies of each other. One guard that takes the required role as an argument would leave one place to fix instead of two.'),
        links('/docs/login', '/lab'),
      ],
      beside: [code(be('middleware/adminMiddleware.js', 5, 38))],
    },
    {
      title: 'Where errors go',
      blocks: [
        text('Every controller has its own `try` and `catch`, and most of them send the raw error to the user. These are real replies:'),
        table(
          ['Request', 'Reply', 'Better'],
          [
            ['Sign in with an unknown address', '401 `TypeError: Cannot read properties of null (reading \'password\')`', '401 “Wrong email or password”'],
            ['Submit to a problem that does not exist', '500 `Cannot read properties of null (reading \'hiddenTestCases\')`', '404'],
            ['Submit in Python', '500 `ValidationError: … is not a valid enum value`', '400 “Language not supported”'],
            ['List problems when there are none', '404 “Problem is Missing”', '200 and an empty list'],
            ['Any request while MongoDB is down', '401 `connect ECONNREFUSED`', '503'],
          ],
        ),
        text('Express 5 also forwards rejected promises to one error handler. Letting errors reach it would replace all the copies with one consistent answer.'),
      ],
    },
    {
      title: 'Not used',
      blocks: [
        list(
          '`react-tsparticles` and `tsparticles` are listed as backend dependencies. They draw particle animations in a browser.',
          '`package.json` still says `day01` and has no start script. The server is started with `node src/index.js`.',
          '`videoSection.js` imports `sanitizeFilter` from Mongoose and never calls it. It would have closed the hole described under [Login and logout](/docs/login).',
        ),
      ],
    },
  ],
};

export const frontend: Doc = {
  id: 'frontend',
  title: 'Frontend',
  lead: 'React 19, nine addresses, and one piece of shared state: who is signed in.',
  sections: [
    {
      title: 'Nine addresses',
      blocks: [
        table(
          ['Address', 'Shows', 'Who gets in'],
          [
            ['`/`', 'The problem list with filters', 'Signed in, otherwise to `/signup`'],
            ['`/signup`, `/login`', 'The two forms', 'Signed out, otherwise to `/`'],
            ['`/problem/:problemId`', 'Description, editor, results, chat', 'Anyone, but signed out it is an empty shell'],
            ['`/admin`', 'Four cards', 'Admins'],
            ['`/admin/create`', 'The Create Problem form', 'Admins'],
            ['`/admin/delete`', 'The list with delete buttons', 'Admins'],
            ['`/admin/video`, `/admin/upload/:problemId`', 'Video list and upload', 'Admins'],
          ],
        ),
        text('One of the four admin cards, Update Problem, points to `/admin/update`. No such address exists, and there is no page for unknown addresses, so it opens an empty screen. The API behind it is ready; only the page was never written.'),
      ],
      beside: [code(fe('App.jsx', 34, 68))],
    },
    {
      title: 'Who is signed in?',
      blocks: [
        text('The Redux store has a single slice, `auth`, with four actions: register, log in, check, log out. When the app starts it runs the check, `GET /user/check`, because the page itself cannot tell from the cookie who the user is.'),
        text('The start value `loading: false` has a side effect. The first drawing happens before the check has begun, so for a moment the app believes nobody is signed in, and the guards act on it. An admin who refreshes `/admin/create` is sent to `/signup` and, once the check succeeds, to `/`. With `loading: true` as the start value the app would wait for the answer.'),
      ],
      beside: [
        code(fe('authSlice.js', 55, 63)),
        code(fe('App.jsx', 19, 30), 'Effects run after the first drawing, so the check starts too late for the guards.'),
      ],
    },
    {
      title: 'The problem page',
      blocks: [
        text('One component of 600 lines holds the whole screen: five tabs on the left, three on the right, and eight pieces of local state. The editor is Monaco, the one from VS Code, which the `@monaco-editor/react` package loads from a CDN.'),
        text('The effect that loads the problem depends on the chosen language. Switching from JavaScript to Java loads the whole problem again and puts the starter code into the editor. What you had typed is gone, also when you switch back.'),
      ],
      beside: [code(fe('Pages/ProblemPage.jsx', 74, 88))],
    },
    {
      title: 'Forms',
      blocks: [
        text('React Hook Form keeps the fields, Zod describes what is valid. The Create Problem form is the big one: lists of test cases that grow and shrink, and three fixed languages.'),
        text('A Zod schema in the page and a Mongoose schema on the server describe the same thing in two places, and nothing compares them. They have drifted apart in three names, which is why that form [cannot save](/lab).'),
      ],
      beside: [code(fe('components/AdminPanel.jsx', 8, 21))],
    },
    {
      title: 'What people do not see',
      blocks: [
        text('Several screens stay silent when something goes wrong. All of these were observed in the running app:'),
        table(
          ['Situation', 'What the page shows'],
          [
            ['Wrong password at login', 'The form again, now empty'],
            ['Password without a capital letter at sign-up', 'The form again, now empty'],
            ['Wrong answer', 'A red cross and “Test Cases Passed: 0/3”'],
            ['Submit fails on the server', '“Click "Submit" to submit your solution for evaluation.”'],
            ['Run fails on the server', 'A blank page'],
            ['No submissions yet', 'A blank page'],
            ['Problem without a video', 'A player with the length “NaN:NaN”'],
            ['Device in light mode', 'Titles in near-black on black'],
          ],
        ),
        text('The project’s own linter knew about the first one. `npm run lint` reports six errors, and one of them is that `error` in `Login.jsx` is read and never used.'),
      ],
      beside: [code(fe('Pages/Login.jsx', 17, 19))],
    },
    {
      title: 'Not used',
      blocks: [
        list(
          '`Pages/AdminPanel.jsx` is a byte-for-byte copy of `components/AdminPanel.jsx`. Only the second one is imported.',
          '`Home.jsx` draws a particle animation. Nothing imports it, and the packages it needs are not installed in the frontend.',
          'The built site, `dist`, is in the repository. It is made from the source by `npm run build` and could be left out.',
        ),
      ],
    },
  ],
};

export const run: Doc = {
  id: 'run',
  title: 'Run it yourself',
  lead: 'Every step here was needed, in this order, to start the project on a clean Linux machine.',
  sections: [
    {
      title: 'What you need',
      blocks: [
        list(
          'Node.js 22, MongoDB and Redis. Both databases can run on your own machine.',
          'Your own accounts for Judge0, Gemini and Cloudinary if you want those features to work.',
          'No accounts? This guide’s repository has an `experiments` folder that starts the project with local stand-ins for all three.',
        ),
      ],
    },
    {
      title: 'Start the backend',
      blocks: [
        text('**Install.** A plain `npm ci` refuses the lock file, because it does not match what `package.json` asks for. With `--legacy-peer-deps` you get exactly the locked versions.'),
        text('**Rename a folder, on Linux only.** The folder is `Models`, the code asks for `models`. On macOS and Windows that is the same thing. On Linux, and so on EC2, the server stops with “Cannot find module \'../models/user\'”.'),
        text('**Write a `.env` file** with your own values, and point `config/redis.js` at your own Redis. Never commit that file. A key that was ever committed has to be replaced, because deleting the file does not remove it from the history.'),
      ],
      beside: [
        sample('Backend', 'cd Day09\nnpm ci --legacy-peer-deps\nmv src/Models src/models      # Linux only\nnode src/index.js             # there is no start script'),
        code(file('README.md', 228, 234), 'The README lists the names of the variables, with placeholders:'),
      ],
    },
    {
      title: 'Start the frontend',
      blocks: [text('It expects the API on port 3000, and the API expects the page on port 5173. Those are the defaults, so there is nothing to set.')],
      beside: [sample('Frontend', 'cd 09frontend\nnpm ci\nnpm run dev                   # http://localhost:5173')],
    },
    {
      title: 'Make yourself an admin',
      blocks: [
        text('Signing up always creates a normal user, and only an admin can create another admin. So the first one has to be made in the database. Sign in again afterwards: the role is part of the token, and your current token still says `user`.'),
        text('On a fresh database, also drop the index that allows only one user. MongoDB will not build it again once two people have signed up.'),
      ],
      beside: [
        sample('In mongosh', 'db.users.updateOne(\n  { emailId: "you@example.com" },\n  { $set: { role: "admin" } }\n)\n\ndb.users.dropIndex("problemSolved_1")'),
        links('/demos/index'),
      ],
    },
    {
      title: 'Add a problem',
      blocks: [
        text('The form in the admin area cannot save, so send the problem to the API yourself. Mind the spelling: `explaination` in the test cases, `c++` in the reference solution, but `cpp` in the starter code, because the editor looks for that name.'),
      ],
      beside: [
        sample(
          'POST /problem/create',
          `{
  "title": "Add Two Numbers",
  "description": "Print the sum of two integers.",
  "difficulty": "easy",
  "tags": "array",
  "visibleTestCases": [
    { "input": "2 3", "output": "5", "explaination": "2 + 3" }
  ],
  "hiddenTestCases": [{ "input": "1 1", "output": "2" }],
  "startCode": [
    { "language": "cpp", "initialCode": "// your code" }
  ],
  "referenceSolution": [
    { "language": "c++", "completeCode": "…" }
  ]
}`,
        ),
      ],
    },
  ],
};
