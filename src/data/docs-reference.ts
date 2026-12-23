import results from '../../experiments/results.json';
import { be, fe } from '../lib/source';
import { code, links, list, table, text } from './blocks';
import { FIXES } from './fixes';
import type { Doc } from './types';

const seen = results.asCommitted;
const fixed = results.withFixes;

export const numbers: Doc = {
  id: 'numbers',
  title: 'The numbers',
  lead: 'The constants in the code, and the values measured while it ran.',
  sections: [
    {
      title: 'In the code',
      blocks: [
        table(
          ['Number', 'What it is', 'Where'],
          [
            ['1 hour', 'Lifetime of a login token and its cookie', '`userAuthent.js`'],
            ['10', 'bcrypt cost: the password hash takes 2¹⁰ rounds', '`userAuthent.js`'],
            ['8', 'Shortest password. The server also wants upper case, lower case, a number and a symbol', '`Signup.jsx`, `validator.js`'],
            ['3 to 20', 'Length of a first name', '`user.js`'],
            ['63, 62, 54', 'Judge0’s numbers for JavaScript, Java and C++', '`problemUtility.js`'],
            ['3', 'Judge0’s status for Accepted. 1 and 2 mean not finished, 4 and up mean failed', '`userSubmission.js`'],
            ['1,000 ms', 'Intended wait between two questions to the judge', '`problemUtility.js`'],
            ['100 MB', 'Largest video the upload form accepts', '`AdminUpload.jsx`'],
            ['3', 'Languages every new problem needs, each with starter code and a solution', '`AdminPanel.jsx`'],
            ['3000 and 5173', 'Ports of the API and the page during development', '`axiosClient.js`, `index.js`'],
            ['19', 'Routes of the API', '`routes`'],
          ],
        ),
      ],
      beside: [code(be('controllers/userAuthent.js', 19, 23)), code(fe('components/AdminUpload.jsx', 140, 144))],
    },
    {
      title: 'Set by the services',
      blocks: [
        table(
          ['Number', 'What it is', 'Source'],
          [
            ['20', 'Submissions in one batch', 'Default in Judge0’s `judge0.conf`'],
            ['100 kB', 'Largest JSON body', 'Default of Express’s `express.json()`'],
            ['30 s', 'How long the database library looks for a server', 'Default of the MongoDB driver'],
            ['16 MB', 'Largest MongoDB document', 'MongoDB’s limit'],
          ],
        ),
      ],
    },
    {
      title: 'Measured',
      blocks: [
        table(
          ['What', 'Value'],
          [
            ['How long `waiting(1000)` waits', `${seen.waitingFor1000MsTakes} ms as committed, ${fixed.waitingFor1000MsTakes.toLocaleString('en')} ms with the fix`],
            ['Questions to a judge that needs 2 s, at 100 ms each', `${seen.polling[1].statusRequests} as committed, ${fixed.polling[1].statusRequests} with a working wait`],
            ['Time before an answer when MongoDB is down', `${seen.mongoStops.waitedSeconds} s, then ${seen.mongoStops.status}`],
            ['Lifetime left on a logout entry, right after logging out', `${seen.logout.secondsLeft.toLocaleString('en')} s`],
            ['Judge batches used by one refused Create Problem form', String(seen.createForm.judgeBatches)],
            ['Contrast of a problem title on black', `${seen.page.titleContrastOnBlack.light} to 1 in light mode, ${seen.page.titleContrastOnBlack.dark} to 1 in dark mode. Readable text needs 4.5`],
          ],
          `On ${results.checkedOn}. ${results.machine}. The outside services were local stand-ins.`,
        ),
        links('/docs/evidence'),
      ],
    },
  ],
};

const count = (value: number, one: string, many: string) => `${value} ${value === 1 ? one : many}`;

export const evidence: Doc = {
  id: 'evidence',
  title: 'How this was checked',
  lead: 'Nothing in this guide about behaviour is a guess. The project was started, used and broken, and the results were written down.',
  sections: [
    {
      title: 'The setup',
      blocks: [
        text('Two copies of the project ran side by side: one as committed, one with the fixes this guide suggests. Both were asked the same things, over HTTP and in a real browser.'),
        table(
          ['Part', 'In the experiments'],
          [
            ['Backend and frontend', 'The project’s own code, with the versions from its lock files'],
            ['MongoDB and Redis', 'Real servers, started empty'],
            ['Judge0', 'A stand-in that really compiles and runs the programs, with Judge0’s status numbers and its limit of 20'],
            ['Gemini and Cloudinary', 'Stand-ins that record what they are sent'],
          ],
        ),
        text('The project’s own accounts were never used. The scripts and the full results are in the `experiments` folder of this guide’s repository, so anyone can run them again.'),
      ],
    },
    {
      title: 'Before and after',
      blocks: [
        table(
          ['Tried', 'As committed', 'With the suggested fix'],
          [
            ['A second person signs up', `${seen.secondSignUp.status}, duplicate key`, `${fixed.secondSignUp.status}, signed in`],
            ['Submit a wrong answer', `Stored as “${seen.verdicts[1].stored}”, marked as solved`, `Stored as “${fixed.verdicts[1].stored}”, not solved`],
            ['Submit code that does not compile', `Stored as “${seen.verdicts[3].stored}”, no message`, `Stored as “${fixed.verdicts[3].stored}”, with the compiler’s message`],
            ['The judge needs 2 s, 100 ms per question', count(seen.polling[1].statusRequests, 'question', 'questions'), count(fixed.polling[1].statusRequests, 'question', 'questions')],
            ['The AI service refuses', 'The API process ends', `The asker gets a ${fixed.aiRefuses.chat.status}, everyone else is fine`],
            ['Redis stops for a moment', 'The API process ends', 'Requests wait, then go on when Redis is back'],
            ['Save the Create Problem form', `${seen.createForm.status}, field missing`, `${fixed.createForm.status}, saved, and the starter code appears`],
            ['Open an empty submission history', 'Blank page', '“No submissions found for this problem”'],
            ['A demoted admin deletes a problem', `${seen.demotedAdmin.status}, deleted`, `${fixed.demotedAdmin.status}, refused`],
            ['Ask the tutor a first question', 'The question is not in the request', 'The question is the last message'],
          ],
          `${FIXES.length} fixes, each applied to a copy exactly as the bug lab shows it.`,
        ),
        links('/lab', '/docs/issues'),
      ],
    },
    {
      title: 'What was not checked',
      blocks: [
        list(
          'The deployed site. Its server configuration is not in the repository.',
          'The real Judge0, Gemini and Cloudinary services, their quotas and their current behaviour.',
          'Many users at once. The numbers here show what the code does, not how much it can carry.',
        ),
      ],
    },
    {
      title: 'How the guide stays honest',
      blocks: [
        list(
          'No code is typed by hand. Every excerpt is copied out of the project by a script, from a fixed commit.',
          'A test compares each excerpt with the project again, line by line.',
          'Measured values are read from the results file, not written into the text.',
          'Suggested fixes are labelled as such. None of them is in the project.',
        ),
      ],
    },
  ],
};

export const words: Doc = {
  id: 'words',
  title: 'Words used here',
  lead: 'Short definitions, each with the place where the project uses the thing.',
  sections: [
    {
      title: 'Judging',
      blocks: [
        table(
          ['Word', 'Meaning', 'In this project'],
          [
            ['Online judge', 'A service that runs a program against test cases and says whether it is right', 'Judge0'],
            ['Verdict', 'The judge’s conclusion, such as Accepted or Time Limit Exceeded', 'Reduced to accepted, wrong or error'],
            ['Hidden test', 'A test the user cannot see, so an answer cannot be made to fit it', '`hiddenTestCases`'],
            ['Standard input and output', 'The text a program reads and prints', 'How tests go in and answers come out'],
            ['Polling', 'Asking again and again until something is finished', '`submitToken`'],
            ['Quota', 'How many requests a service allows in a period', 'Judge0 and Gemini'],
          ],
        ),
      ],
    },
    {
      title: 'Login',
      blocks: [
        table(
          ['Word', 'Meaning', 'In this project'],
          [
            ['JWT', 'JSON Web Token: readable data plus a signature that proves nobody changed it', 'The `token` cookie'],
            ['Signature', 'A hash made with a secret key. Only a holder of the key can make a matching one', 'Tokens and video uploads'],
            ['Hash', 'A one-way fingerprint of some data', 'Passwords, with bcrypt'],
            ['Blocklist', 'A list of things that no longer count', 'Logged-out tokens in Redis'],
            ['Expiry, TTL', 'A time after which an entry removes itself', '`expireAt` on each logout entry'],
            ['Middleware', 'A function that runs before the real work of a request', 'The two guards'],
          ],
        ),
      ],
    },
    {
      title: 'Data and errors',
      blocks: [
        table(
          ['Word', 'Meaning', 'In this project'],
          [
            ['Collection, document', 'MongoDB’s table and row. A document can contain lists', 'Four collections'],
            ['Index', 'A sorted list that makes a search fast. A unique one also forbids repeats', '`userId + problemId`'],
            ['Schema', 'The agreed shape of the data', 'Mongoose on the server, Zod in the page'],
            ['Promise, `await`', 'A result that comes later, and waiting for it', 'Every call to a service'],
            ['Unhandled rejection', 'A promise that failed with nobody listening. Node ends the process', 'The AI tutor'],
            ['CORS', 'The rules for a page that calls another address', 'Needed only during development'],
            ['Race', 'Two things at once that spoil each other', 'Two submissions at the same moment'],
          ],
        ),
      ],
    },
  ],
};
