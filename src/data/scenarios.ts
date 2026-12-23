import results from '../../experiments/results.json';
import { be, fe } from '../lib/source';
import type { Scenario, Step } from './types';

const secondsLeft = results.asCommitted.logout.secondsLeft.toLocaleString('en');

/** Every signed-in request starts like this (userMiddleware.js). */
const whoIsAsking: Step[] = [
  {
    from: 'api', to: 'mongo', label: 'load this user', kind: 'call',
    what: 'The middleware checks the token’s signature and age, then loads the user it names. This happens on every signed-in request.',
    data: 'users.findById("64a1…")',
    code: be('middleware/userMiddleware.js', 7, 18),
  },
  {
    from: 'api', to: 'redis', label: 'logged out?', kind: 'call',
    what: 'It also asks Redis whether this token was logged out. No entry, so the request may go on.',
    data: 'EXISTS token:eyJhbGci…  →  0',
    code: be('middleware/userMiddleware.js', 21, 24),
  },
];

const sendToJudge: Step[] = [
  {
    from: 'api', to: 'judge', label: 'code and 3 tests', kind: 'call',
    what: 'The API builds one entry per hidden test, each with the code, the input and the expected output, and sends them in one batch.',
    data: '[{ source_code, language_id: 63, stdin: "1 1", expected_output: "2" }, …]',
    code: be('controllers/userSubmission.js', 41, 50),
  },
  {
    from: 'judge', to: 'api', label: '3 tokens', kind: 'reply',
    what: 'Judge0 does not wait for the code to finish. It answers at once with one receipt per test.',
    data: '[{ token: "db54…" }, { token: "ecc5…" }, { token: "1b35…" }]',
    code: be('controllers/userSubmission.js', 52, 54),
  },
  {
    from: 'api', to: 'judge', label: 'finished yet?', kind: 'call',
    what: 'The API asks for the results until every test has one. It means to wait a second between questions, but the wait does nothing, so it asks again immediately.',
    data: 'GET /submissions/batch?tokens=db54…,ecc5…,1b35…',
    code: be('utils/problemUtility.js', 64, 80),
  },
];

const submitStart: Step[] = [
  {
    from: 'browser', to: 'api', label: 'Submit', kind: 'call',
    what: 'The page posts the code and the language. The request stays open until the verdict is known.',
    data: 'POST /submission/submit/64b0…  { code, language: "javascript" }',
    code: fe('Pages/ProblemPage.jsx', 122, 137),
  },
  ...whoIsAsking,
  {
    from: 'api', to: 'mongo', label: 'problem and hidden tests', kind: 'call',
    what: 'Submit uses the hidden test cases. They are read here, on the server, and never sent to the browser.',
    data: 'problems.findById("64b0…")',
    code: be('controllers/userSubmission.js', 26),
  },
  {
    from: 'api', to: 'mongo', label: 'save as “pending”', kind: 'call',
    what: 'The submission is stored before it is judged. If anything fails after this point, the attempt is still on record.',
    data: '{ code, language, status: "pending", testCasesTotal: 3 }',
    code: be('controllers/userSubmission.js', 30, 37),
  },
  ...sendToJudge,
];

export const SCENARIOS: Scenario[] = [
  {
    id: 'open',
    title: 'Open a problem',
    intro: 'A signed-in user clicks a problem on the home page.',
    steps: [
      {
        from: 'browser', to: 'api', label: 'which problem?', kind: 'call',
        what: 'The page asks for the problem by its id. The browser adds the login cookie by itself.',
        data: 'GET /problem/problemById/64b0…   Cookie: token=eyJhbGci…',
        code: fe('Pages/ProblemPage.jsx', 34, 37),
      },
      ...whoIsAsking,
      {
        from: 'api', to: 'mongo', label: 'the problem', kind: 'call',
        what: 'The query lists the fields it wants. `hiddenTestCases` is not on the list, so the hidden tests stay on the server. `referenceSolution` is, so the answers do not.',
        data: '.select("… visibleTestCases startCode referenceSolution")',
        code: be('controllers/userProblem.js', 163, 165),
      },
      {
        from: 'api', to: 'mongo', label: 'a video for it?', kind: 'call',
        what: 'A second query looks for an editorial video. If there is one, its address and length are merged into the reply.',
        data: 'solutionvideos.findOne({ problemId: "64b0…" })',
        code: be('controllers/userProblem.js', 171, 182),
      },
      {
        from: 'api', to: 'browser', label: 'the whole page', kind: 'reply',
        what: 'One reply fills the whole left side: description, examples, solutions and video. The editor takes the starter code for the chosen language from it.',
        data: '{ title, description, visibleTestCases, startCode, referenceSolution, … }',
        code: fe('Pages/ProblemPage.jsx', 51, 53),
      },
    ],
    takeaway: 'Three lookups in MongoDB and one in Redis for one page. Two of the four only establish who is asking.',
  },
  {
    id: 'submit-right',
    title: 'Submit a right answer',
    intro: 'The most important path in the project: from the Submit button to the verdict, inside one HTTP request.',
    steps: [
      ...submitStart,
      {
        from: 'judge', to: 'api', label: '3 × Accepted', kind: 'reply',
        what: 'Status 3 means the output matched. The API counts the passed tests, adds up the run times and keeps the highest memory use.',
        data: '{ status_id: 3, time: "0.031", memory: 1024 }, …',
        code: be('controllers/userSubmission.js', 57, 67),
      },
      {
        from: 'api', to: 'mongo', label: 'save “accepted”', kind: 'call',
        what: 'The pending submission gets its verdict, its test count, its run time and its memory.',
        data: '{ status: "accepted", testCasesPassed: 3, runtime: 0.095 }',
        code: be('controllers/userSubmission.js', 80, 86),
      },
      {
        from: 'api', to: 'mongo', label: 'mark as solved', kind: 'call',
        what: 'The problem’s id is added to the user’s solved list, if it is not there yet.',
        data: 'users.problemSolved.push("64b0…")',
        code: be('controllers/userSubmission.js', 92, 95),
      },
      {
        from: 'api', to: 'browser', label: 'Accepted, 3 of 3', kind: 'reply',
        what: 'The page switches to its Result tab and shows the count, the time in seconds and the memory in kilobytes.',
        data: '{ accepted: true, totalTestCases: 3, passedTestCases: 3, runtime, memory }',
        code: be('controllers/userSubmission.js', 97, 104),
      },
    ],
    takeaway: 'Simple to follow because it is all one request. The price: a slow judge means a slow page, and the connection stays open the whole time.',
  },
  {
    id: 'submit-wrong',
    title: 'Submit a wrong answer',
    intro: 'The same path with code that subtracts instead of adding. Watch the last four steps.',
    steps: [
      ...submitStart,
      {
        from: 'judge', to: 'api', label: '3 × Wrong Answer', kind: 'reply',
        what: 'Status 4 is Judge0’s number for Wrong Answer.',
        data: '{ status_id: 4, stdout: "0", expected_output: "2" }, …',
        code: be('controllers/userSubmission.js', 68, 76),
      },
      {
        from: 'api', to: 'mongo', label: 'save “error”', kind: 'fail',
        what: 'The code treats 4 as an error and everything else as wrong, which is the wrong way round. A wrong answer is stored as “error”; a crash or a timeout is stored as “wrong”.',
        data: '{ status: "error", testCasesPassed: 0 }',
        code: be('controllers/userSubmission.js', 80, 86),
      },
      {
        from: 'api', to: 'mongo', label: 'mark as solved anyway', kind: 'fail',
        what: 'Nothing here asks about the verdict. The only question is whether the problem is already on the list, so a wrong answer counts as solved.',
        data: 'users.problemSolved.push("64b0…")',
        code: be('controllers/userSubmission.js', 92, 95),
      },
      {
        from: 'api', to: 'browser', label: 'not accepted, 0 of 3', kind: 'reply',
        what: 'The reply has no reason in it. The page looks for one in a field called `error`, finds nothing, and shows a red cross with no words next to it.',
        data: '{ accepted: false, totalTestCases: 3, passedTestCases: 0 }',
        code: fe('Pages/ProblemPage.jsx', 574, 582),
      },
    ],
    takeaway: 'Back on the home page, the problem now carries a green “Solved” badge.',
  },
  {
    id: 'run',
    title: 'Run the examples',
    intro: 'Run is Submit without consequences: the visible tests, and nothing stored.',
    steps: [
      {
        from: 'browser', to: 'api', label: 'Run', kind: 'call',
        what: 'Same body as Submit, different address.',
        data: 'POST /submission/run/64b0…  { code, language: "javascript" }',
        code: fe('Pages/ProblemPage.jsx', 98, 110),
      },
      ...whoIsAsking,
      {
        from: 'api', to: 'mongo', label: 'problem and examples', kind: 'call',
        what: 'This time the visible test cases are used, the ones already printed in the description.',
        code: be('controllers/userSubmission.js', 122, 135),
      },
      {
        from: 'api', to: 'judge', label: 'code and 2 tests', kind: 'call',
        what: 'The same batch call and the same polling as Submit.',
        code: be('controllers/userSubmission.js', 137, 141),
      },
      {
        from: 'judge', to: 'api', label: 'results per test', kind: 'reply',
        what: 'The loop computes an error message, but it is never put into the reply.',
        code: be('controllers/userSubmission.js', 149, 163),
      },
      {
        from: 'api', to: 'browser', label: 'every test in detail', kind: 'reply',
        what: 'Judge0’s raw results go to the browser, which lists input, expected and actual output for each test. If the code did not compile, the compiler’s message is in there too, but the page does not show it.',
        data: '{ success: true, testCases: [ … ], runtime, memory }',
        code: be('controllers/userSubmission.js', 165, 170),
      },
    ],
    takeaway: 'Run can be generous with detail because its tests are public. Submit returns only a count, so it cannot leak a hidden test.',
  },
  {
    id: 'signup',
    title: 'Sign up',
    intro: 'A new visitor fills in a name, an email address and a password.',
    steps: [
      {
        from: 'browser', to: 'api', label: 'name, email, password', kind: 'call',
        what: 'The form has already checked that the password has 8 characters. The server is stricter.',
        data: 'POST /user/register  { firstName, emailId, password }',
        code: fe('Pages/Signup.jsx', 9, 13),
      },
      {
        from: 'api', to: 'api', label: 'check and hash', kind: 'call',
        what: 'Upper case, lower case, a number and a symbol are required too. The password is then hashed with bcrypt, and the role is set to “user” whatever the request said.',
        data: 'bcrypt.hash(password, 10)',
        code: be('controllers/userAuthent.js', 11, 15),
      },
      {
        from: 'api', to: 'mongo', label: 'new user', kind: 'call',
        what: 'On a fresh database this works once. The second new user is refused, because a unique index does not allow two people with an empty solved list.',
        data: 'users.insertOne({ firstName, emailId, password: "$2b$10$…", role: "user", problemSolved: [] })',
        code: be('Models/user.js', 35, 43),
      },
      {
        from: 'api', to: 'browser', label: 'signed in', kind: 'reply',
        what: 'The reply sets a cookie with a token that is valid for one hour. There is no separate step to confirm the address.',
        data: 'Set-Cookie: token=eyJhbGci…; Max-Age=3600; Path=/',
        code: be('controllers/userAuthent.js', 19, 34),
      },
    ],
    takeaway: 'Signing up also signs you in. The cookie is the only thing the browser keeps.',
  },
  {
    id: 'logout',
    title: 'Log out, then try the old token',
    intro: 'A signed token stays valid until it expires. Logging out has to do something about that.',
    steps: [
      {
        from: 'browser', to: 'api', label: 'Log out', kind: 'call',
        what: 'The menu on the home page sends a request. Forgetting the user in the browser would not be enough.',
        data: 'POST /user/logout   Cookie: token=eyJhbGci…',
        code: fe('Pages/Homepage.jsx', 41, 44),
      },
      {
        from: 'api', to: 'redis', label: 'block this token', kind: 'call',
        what: 'The whole token becomes a key in Redis. It is set to vanish at the moment the token would have expired anyway, so the list cleans itself.',
        data: 'SET token:eyJhbGci… Blocked   EXPIREAT … 1767229200',
        code: be('controllers/userAuthent.js', 78, 82),
      },
      {
        from: 'api', to: 'browser', label: 'cookie cleared', kind: 'reply',
        what: 'The cookie is overwritten with one that has already expired.',
        code: be('controllers/userAuthent.js', 86, 87),
      },
      {
        from: 'browser', to: 'api', label: 'the old token again', kind: 'call',
        what: 'Suppose somebody copied the token earlier and sends it now. Its signature is still good.',
        data: 'GET /user/check   Cookie: token=eyJhbGci…',
        code: be('routes/userAuth.js', 20, 26),
      },
      {
        from: 'api', to: 'redis', label: 'logged out?', kind: 'call',
        what: 'This time Redis has an entry.',
        data: 'EXISTS token:eyJhbGci…  →  1',
        code: be('middleware/userMiddleware.js', 21, 24),
      },
      {
        from: 'api', to: 'browser', label: '401 Invalid Token', kind: 'fail',
        what: `The request is refused. Measured right after logging out, the entry had ${secondsLeft} seconds left.`,
        data: '401  Error: Invalid Token',
        code: be('middleware/userMiddleware.js', 28, 30),
      },
    ],
    takeaway: 'This list is everything the project uses Redis for.',
  },
  {
    id: 'create',
    title: 'Add a problem as an admin',
    intro: 'An admin fills in the Create Problem form: a title, test cases, starter code and a working solution in all three languages.',
    steps: [
      {
        from: 'browser', to: 'api', label: 'the new problem', kind: 'call',
        what: 'The form checks its own fields first. It calls the third field of an example `explanation`.',
        data: 'POST /problem/create  { title, …, visibleTestCases: [{ input, output, explanation }] }',
        code: fe('components/AdminPanel.jsx', 13, 21),
      },
      {
        from: 'api', to: 'api', label: 'an admin?', kind: 'call',
        what: 'The admin middleware reads the role from the token, not from the user it has just loaded.',
        code: be('middleware/adminMiddleware.js', 18, 24),
      },
      {
        from: 'api', to: 'judge', label: 'run the solutions', kind: 'call',
        what: 'A good idea: before a problem is saved, its own reference solutions must pass. One batch per language, but only against the visible tests.',
        data: '3 batches: C++, Java, JavaScript',
        code: be('controllers/userProblem.js', 26, 49),
      },
      {
        from: 'judge', to: 'api', label: 'all Accepted', kind: 'reply',
        what: 'A single failed test would stop here with “Error Occured”, without saying which language or which test.',
        code: be('controllers/userProblem.js', 53, 57),
      },
      {
        from: 'api', to: 'mongo', label: 'save it', kind: 'fail',
        what: 'The database wants the field to be called `explaination`. It is required, it is missing, and the save is refused.',
        data: 'ValidationError: visibleTestCases.0.explaination: Path `explaination` is required.',
        code: be('Models/problem.js', 33, 36),
      },
      {
        from: 'api', to: 'browser', label: '400', kind: 'fail',
        what: 'The admin sees “Error: Request failed with status code 400”. The helpful text is in the reply, but the page looks for it in the wrong place.',
        code: fe('components/AdminPanel.jsx', 89, 97),
      },
    ],
    takeaway: 'As committed, this form cannot save any problem. They have to be added another way, for example with an API tool.',
  },
  {
    id: 'video',
    title: 'Upload an editorial video',
    intro: 'The file goes from the admin’s browser straight to Cloudinary. The API only signs a permission slip.',
    steps: [
      {
        from: 'browser', to: 'api', label: 'may I upload?', kind: 'call',
        what: 'The page asks for permission to upload one video for one problem.',
        data: 'GET /video/create/64b0…',
        code: fe('components/AdminUpload.jsx', 35, 46),
      },
      {
        from: 'api', to: 'mongo', label: 'does it exist?', kind: 'call',
        what: 'A video can only be added to a real problem.',
        code: be('controllers/videoSection.js', 19, 22),
      },
      {
        from: 'api', to: 'browser', label: 'a signature', kind: 'reply',
        what: 'The API picks the file’s name and signs it together with the time. The secret key stays on the server; only the result of using it is sent.',
        data: '{ signature, timestamp, public_id, api_key, cloud_name, upload_url }',
        code: be('controllers/videoSection.js', 25, 47),
      },
      {
        from: 'browser', to: 'cloudinary', label: 'the video itself', kind: 'call',
        what: 'Up to 100 MB travel directly to Cloudinary, which repeats the calculation and checks the signature. The page shows the progress.',
        data: 'POST …/video/upload  (file, signature, timestamp, public_id, api_key)',
        code: fe('components/AdminUpload.jsx', 48, 67),
      },
      {
        from: 'cloudinary', to: 'browser', label: 'address and length', kind: 'reply',
        what: 'Cloudinary answers the browser, not the API. The API does not know yet that a video exists.',
        data: '{ public_id, secure_url, duration }',
        code: fe('components/AdminUpload.jsx', 69, 77),
      },
      {
        from: 'browser', to: 'api', label: 'please save this', kind: 'call',
        what: 'The page reports what it uploaded.',
        data: 'POST /video/save  { problemId, cloudinaryPublicId, secureUrl, duration }',
        code: fe('components/AdminUpload.jsx', 71, 77),
      },
      {
        from: 'api', to: 'cloudinary', label: 'is it really there?', kind: 'call',
        what: 'The API does not take the browser’s word for it and looks the video up. The address, however, is saved exactly as the browser sent it.',
        code: be('controllers/videoSection.js', 61, 68),
      },
      {
        from: 'api', to: 'mongo', label: 'save the record', kind: 'call',
        what: 'MongoDB stores where the video is, never the video itself.',
        data: '{ problemId, userId, cloudinaryPublicId, secureUrl, duration, thumbnailUrl }',
        code: be('controllers/videoSection.js', 97, 104),
      },
    ],
    takeaway: 'The biggest data in the project never touches its server.',
  },
  {
    id: 'tutor',
    title: 'Ask the AI tutor',
    intro: 'Someone opens the ChatAI tab and types “Is a hash map useful here?”',
    steps: [
      {
        from: 'browser', to: 'api', label: 'the chat so far', kind: 'fail',
        what: 'The page adds the question to its list, but the request is built from the list as it was before. The question stays behind.',
        data: 'messages: [ "Hi, How are you", "I am Good" ]',
        code: fe('components/ChatAi.jsx', 24, 38),
      },
      ...whoIsAsking,
      {
        from: 'api', to: 'gemini', label: 'rules and chat', kind: 'call',
        what: 'The API adds the tutor’s rules and the problem. The examples are a list of objects dropped into text, so the model reads “[object Object]” where the examples should be.',
        data: '[EXAMPLES]: [object Object],[object Object]',
        code: be('controllers/solveDoubt.js', 14, 20),
      },
      {
        from: 'gemini', to: 'api', label: 'an answer', kind: 'reply',
        what: 'The model answers the last thing it was sent: “I am Good”.',
        code: be('controllers/solveDoubt.js', 84, 86),
      },
      {
        from: 'api', to: 'browser', label: 'the answer', kind: 'reply',
        what: 'The page shows the answer under the question it was never asked. The next request will contain this question, one turn late.',
        code: fe('components/ChatAi.jsx', 40, 46),
      },
    ],
    takeaway: 'The tutor is always one message behind. Try it in the [chat demo](/demos/chat).',
  },
  {
    id: 'tutor-fails',
    title: 'The AI refuses to answer',
    intro: 'A quota is used up, a key has expired, or the model has been retired. Gemini answers with an error.',
    down: ['gemini'],
    steps: [
      {
        from: 'browser', to: 'api', label: 'a question', kind: 'call',
        what: 'One user asks the tutor something.',
        code: fe('components/ChatAi.jsx', 31, 38),
      },
      {
        from: 'api', to: 'gemini', label: 'generateContent', kind: 'call',
        what: 'The call is made inside a small function named `main`.',
        code: be('controllers/solveDoubt.js', 8, 11),
      },
      {
        from: 'gemini', to: 'api', label: 'an error', kind: 'fail',
        what: 'The library throws. There is a `catch` right below, but `main()` was started without `await`, so the catch has already been left behind.',
        code: be('controllers/solveDoubt.js', 90, 95),
      },
      {
        from: 'api', to: 'api', label: 'the process ends', kind: 'fail',
        what: 'An error in a promise that nobody handles ends a Node process. This process was the whole API.',
        data: 'exit code 1',
      },
      {
        from: 'browser', to: 'api', label: 'anyone, anything', kind: 'fail',
        what: 'Now nobody gets an answer. In the test, a second user reloaded the page and landed on the sign-up form.',
        data: 'ECONNREFUSED',
        code: fe('authSlice.js', 110, 115),
      },
    ],
    takeaway: 'One question from one person takes the site down for everyone, until something restarts it.',
  },
  {
    id: 'judge-fails',
    title: 'The judge refuses to work',
    intro: 'Judge0 is used through a hosted API with a quota. When it is used up, every request is refused.',
    down: ['judge'],
    steps: [
      {
        from: 'browser', to: 'api', label: 'Submit', kind: 'call',
        what: 'A user submits a perfectly good answer.',
        code: fe('Pages/ProblemPage.jsx', 126, 133),
      },
      {
        from: 'api', to: 'mongo', label: 'save as “pending”', kind: 'call',
        what: 'As always, the attempt is stored first.',
        code: be('controllers/userSubmission.js', 30, 37),
      },
      {
        from: 'api', to: 'judge', label: 'refused', kind: 'fail',
        what: 'The refusal is caught, printed to the log and forgotten. The function returns nothing at all.',
        data: '429 Too Many Requests  →  undefined',
        code: be('utils/problemUtility.js', 31, 38),
      },
      {
        from: 'api', to: 'browser', label: '500', kind: 'fail',
        what: 'The next line tries to read the missing result. The user gets a server error, and the submission stays “pending” for good.',
        data: 'TypeError: Cannot read properties of undefined (reading \'map\')',
        code: be('controllers/userSubmission.js', 50, 52),
      },
      {
        from: 'browser', to: 'browser', label: 'no word about it', kind: 'fail',
        what: 'After Submit the page still says “Click Submit to submit your solution for evaluation.” After Run it goes blank, because it expects a list of tests in the error.',
        code: fe('Pages/ProblemPage.jsx', 111, 119),
      },
    ],
    takeaway: 'Catching an error is only half of the job. The caller has to learn that something went wrong.',
  },
  {
    id: 'mongo-stops',
    title: 'MongoDB goes away',
    intro: 'The database is restarted or unreachable while the API keeps running.',
    down: ['mongo'],
    steps: [
      {
        from: 'browser', to: 'api', label: 'who am I?', kind: 'call',
        what: 'A signed-in user reloads the page. The app starts by asking who is signed in.',
        data: 'GET /user/check',
        code: fe('authSlice.js', 28, 41),
      },
      {
        from: 'api', to: 'mongo', label: 'load this user', kind: 'fail',
        what: 'No answer. The database library keeps trying for 30 seconds, its default, before it gives up.',
        data: 'measured: 30 s',
        code: be('middleware/userMiddleware.js', 15),
      },
      {
        from: 'api', to: 'browser', label: '401', kind: 'fail',
        what: 'Every problem inside the middleware is reported as 401, “you are not signed in”, even when the real problem is the database.',
        data: '401  Error: connect ECONNREFUSED',
        code: be('middleware/userMiddleware.js', 28, 30),
      },
      {
        from: 'browser', to: 'browser', label: 'to the sign-up page', kind: 'fail',
        what: 'The app believes it. A signed-in user with a valid cookie is shown the sign-up form.',
        code: fe('App.jsx', 35, 40),
      },
    ],
    takeaway: 'When MongoDB comes back, so does the API, without a restart. The one part that recovers by itself.',
  },
];
