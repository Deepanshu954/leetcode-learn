import { be, fe, file, type CodeRef } from '../lib/source';

export type Severity = 'High' | 'Medium' | 'Low';
export type Area = 'Backend' | 'Frontend' | 'Data';

export interface Issue {
  title: string;
  effect: string;
  severity: Severity;
  area: Area;
  where: CodeRef;
  /** The page of this guide that shows it. */
  see?: string;
}

/** Everything found by reading the code and running it, most serious first. */
export const ISSUES: Issue[] = [
  { title: 'One failed AI call stops the API', effect: 'Everyone is locked out until the process is restarted.', severity: 'High', area: 'Backend', where: be('controllers/solveDoubt.js', 90), see: '/lab' },
  { title: 'A lost Redis connection stops the API', effect: 'The same, whenever Redis restarts or the network drops.', severity: 'High', area: 'Backend', where: be('config/redis.js', 12), see: '/lab' },
  { title: 'Only one person can sign up on a fresh database', effect: 'Also, a problem can be solved by one person only.', severity: 'High', area: 'Data', where: be('Models/user.js', 42), see: '/lab' },
  { title: 'Every judged submission counts as solved', effect: 'The solved list and its badges mean nothing.', severity: 'High', area: 'Backend', where: be('controllers/userSubmission.js', 92, 95), see: '/lab' },
  { title: 'The Create Problem form cannot save', effect: 'It is refused after using three batches at the judge.', severity: 'High', area: 'Data', where: be('Models/problem.js', 33), see: '/lab' },
  { title: 'The backend does not start on Linux', effect: 'The folder is `Models`, the code asks for `models`.', severity: 'High', area: 'Backend', where: be('controllers/userAuthent.js', 2), see: '/docs/run' },
  { title: 'A demoted admin keeps the admin rights', effect: 'For up to one hour, until the token expires.', severity: 'High', area: 'Backend', where: be('middleware/adminMiddleware.js', 20), see: '/lab' },
  { title: 'Scripts can read the login token', effect: 'The cookie has no `HttpOnly`, `Secure` or `SameSite` setting.', severity: 'High', area: 'Backend', where: be('controllers/userAuthent.js', 64), see: '/docs/login' },
  { title: '“Wrong” and “error” are swapped', effect: 'The submission history tells people the opposite of what happened.', severity: 'Medium', area: 'Backend', where: be('controllers/userSubmission.js', 69, 75), see: '/lab' },
  { title: 'The one-second wait does not wait', effect: 'Up to thirteen times as many questions to the judge as intended.', severity: 'Medium', area: 'Backend', where: be('utils/problemUtility.js', 43, 47), see: '/demos/polling' },
  { title: 'The chat is one message behind', effect: 'The tutor answers the previous question, and cannot read the examples.', severity: 'Medium', area: 'Frontend', where: fe('components/ChatAi.jsx', 33), see: '/demos/chat' },
  { title: 'Blank page for a problem without submissions', effect: 'The server answers twice, with a sentence where the page expects a list.', severity: 'Medium', area: 'Backend', where: be('controllers/userProblem.js', 227), see: '/lab' },
  { title: 'Blank page when Run fails', effect: 'The error has no list of tests, and the page reads one anyway.', severity: 'Medium', area: 'Frontend', where: fe('Pages/ProblemPage.jsx', 113, 116), see: '/architecture' },
  { title: 'Submissions stay “pending” when the judge fails', effect: 'They are saved first, and nobody comes back to them.', severity: 'Medium', area: 'Backend', where: be('controllers/userSubmission.js', 105, 107), see: '/architecture' },
  { title: 'No limit on submissions', effect: 'One person can use up the shared quota of the judge and of the AI.', severity: 'Medium', area: 'Backend', where: be('routes/submit.js', 6, 7), see: '/design/qualities' },
  { title: 'Solutions are sent before the problem is solved', effect: 'They are in the first reply, for everybody.', severity: 'Medium', area: 'Backend', where: be('controllers/userProblem.js', 163, 165), see: '/questions/9' },
  { title: 'Reference solutions are tested on visible cases only', effect: 'A mistake in a hidden test makes a problem that nobody can solve.', severity: 'Medium', area: 'Backend', where: be('controllers/userProblem.js', 35), see: '/questions/10' },
  { title: 'Deleting a problem leaves its data behind', effect: 'Submissions, the video and the solved entries stay.', severity: 'Medium', area: 'Data', where: be('controllers/userProblem.js', 148), see: '/docs/database' },
  { title: 'A database outage looks like a logout', effect: 'After 30 seconds the reply is 401, and the app shows the sign-up page.', severity: 'Medium', area: 'Backend', where: be('middleware/userMiddleware.js', 28, 30), see: '/architecture' },
  { title: 'A failed start does not end the process', effect: 'It prints the error and stays, without listening, so nothing restarts it.', severity: 'Medium', area: 'Backend', where: be('index.js', 40, 42), see: '/docs/architecture' },
  { title: 'More than 20 hidden tests', effect: 'The problem can be saved, but every submission to it fails.', severity: 'Medium', area: 'Backend', where: be('controllers/userSubmission.js', 43, 50), see: '/docs/judging' },
  { title: 'Unreadable in light mode', effect: 'Titles have a contrast of 1.2 to 1 against the black background.', severity: 'Medium', area: 'Frontend', where: fe('Pages/Homepage.jsx', 57), see: '/docs/frontend' },
  { title: 'Failed logins and sign-ups say nothing', effect: 'The form comes back empty. The form allows passwords the server refuses.', severity: 'Medium', area: 'Frontend', where: fe('Pages/Login.jsx', 17, 19), see: '/demos/signup' },
  { title: 'Changing the language deletes your code', effect: 'The problem is loaded again and the starter code takes its place.', severity: 'Medium', area: 'Frontend', where: fe('Pages/ProblemPage.jsx', 84), see: '/docs/frontend' },
  { title: 'Creating an admin signs you in as them', effect: 'The reply replaces the cookie of the admin who sent the request.', severity: 'Medium', area: 'Backend', where: be('controllers/userAuthent.js', 110), see: '/docs/login' },
  { title: 'A newer video is never shown', effect: 'A problem can have several, and the page gets the first one found.', severity: 'Medium', area: 'Backend', where: be('controllers/userProblem.js', 171), see: '/docs/video' },
  { title: 'Sign-up accepts a ready-made solved list', effect: 'The whole request body is stored, so a new user can claim solved problems.', severity: 'Medium', area: 'Backend', where: be('controllers/userAuthent.js', 18), see: '/design/api' },
  { title: 'Login replies differ for unknown addresses', effect: 'A stranger can find out who has an account.', severity: 'Low', area: 'Backend', where: be('controllers/userAuthent.js', 47, 51), see: '/docs/login' },
  { title: 'No Admin link after login', effect: 'It appears after a refresh, because the login reply has no role.', severity: 'Low', area: 'Backend', where: be('controllers/userAuthent.js', 53, 57), see: '/docs/login' },
  { title: 'Refreshing an admin page sends you home', effect: 'The guards decide before the login check has finished.', severity: 'Low', area: 'Frontend', where: fe('authSlice.js', 60), see: '/docs/frontend' },
  { title: 'Update Problem opens an empty page', effect: 'The address it links to does not exist.', severity: 'Low', area: 'Frontend', where: fe('Pages/Admin.jsx', 25), see: '/docs/frontend' },
  { title: 'Two columns on a phone', effect: 'The editor is 195 pixels wide on a 390-pixel screen.', severity: 'Low', area: 'Frontend', where: fe('Pages/ProblemPage.jsx', 183), see: '/docs/readme' },
  { title: 'The preview picture is never shown', effect: 'A piece of HTML is stored where an address belongs.', severity: 'Low', area: 'Backend', where: be('controllers/videoSection.js', 91, 93), see: '/docs/video' },
  { title: 'Two submissions at once are both recorded as solving', effect: 'The solved list then holds the same problem twice.', severity: 'Low', area: 'Data', where: be('controllers/userSubmission.js', 92, 93), see: '/questions/8' },
  { title: 'Every badge in the admin lists is red', effect: 'The code compares with “Easy”, the data says “easy”.', severity: 'Low', area: 'Frontend', where: fe('components/AdminDelete.jsx', 95, 99) },
  { title: '`npm ci` refuses the lock file', effect: 'It works with `--legacy-peer-deps`.', severity: 'Low', area: 'Backend', where: file('Day09/package.json', 23, 25), see: '/docs/run' },
];
