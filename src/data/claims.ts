import { file, type CodeRef } from '../lib/source';
import type { Verdict } from './types';

/** What the README promises, checked against the code and the running project. */
export interface Claim {
  claim: CodeRef;
  verdict: Verdict;
  found: string;
}

export const CLAIMS: Claim[] = [
  { claim: file('README.md', 27, 27), verdict: 'Half right', found: 'Both work. On a fresh database, though, only the first person can sign up.' },
  { claim: file('README.md', 28, 28), verdict: 'Accepted', found: 'A signed token with a one-hour lifetime, checked on every request.' },
  { claim: file('README.md', 29, 29), verdict: 'Half right', found: '17 of 19 routes ask for a login; the other two are sign-up and login. The admin guard trusts the role inside the token.' },
  { claim: file('README.md', 42, 42), verdict: 'Accepted', found: 'Filters for difficulty, topic and solved. They run in the browser, over the full list.' },
  { claim: file('README.md', 56, 56), verdict: 'Accepted', found: 'All three compile and run.' },
  { claim: file('README.md', 63, 63), verdict: 'Accepted', found: 'Submitted code never runs on the project’s own server.' },
  { claim: file('README.md', 65, 65), verdict: 'Half right', found: 'Output, yes. A compiler’s message is fetched and never shown.' },
  { claim: file('README.md', 75, 75), verdict: 'Half right', found: 'A video, if there is one. There is no written explanation and no field to store one.' },
  { claim: file('README.md', 76, 76), verdict: 'Accepted', found: 'Uploaded from the browser with a signature from the server.' },
  { claim: file('README.md', 84, 84), verdict: 'Wrong answer', found: 'Redis holds logged-out tokens. Nothing is cached anywhere.' },
  { claim: file('README.md', 92, 92), verdict: 'Accepted', found: 'One slice, for the login. Everything else is local to its page.' },
  { claim: file('README.md', 100, 100), verdict: 'Wrong answer', found: 'On a phone 390 pixels wide, the problem page is two columns of 195 pixels each.' },
  { claim: file('README.md', 104, 104), verdict: 'Half right', found: 'Admin routes are guarded. A demoted admin keeps access until the token expires.' },
  { claim: file('README.md', 105, 105), verdict: 'Half right', found: 'Delete works. The create form is always refused. Update has a route but no page.' },
  { claim: file('README.md', 106, 106), verdict: 'Not built', found: 'Videos only.' },
  { claim: file('README.md', 108, 108), verdict: 'Not built', found: 'No such field, no such route. Every problem is visible to every user.' },
  { claim: file('README.md', 109, 109), verdict: 'Not built', found: 'No route returns other people’s submissions.' },
  { claim: file('README.md', 110, 110), verdict: 'Not built', found: 'The admin page is four cards with links.' },
  { claim: file('README.md', 121, 121), verdict: 'Half right', found: 'It answers, one message late and without seeing the examples.' },
  { claim: file('README.md', 122, 122), verdict: 'Wrong answer', found: 'The user’s code is never sent to it.' },
  { claim: file('README.md', 134, 134), verdict: 'Accepted', found: 'One run per test, compared by the judge.' },
  { claim: file('README.md', 135, 135), verdict: 'Wrong answer', found: 'A failed submission shows a red cross and no word. In the history, “wrong” and “error” are swapped.' },
  { claim: file('README.md', 143, 143), verdict: 'Wrong answer', found: 'The solutions are sent to every signed-in user, solved or not.' },
  { claim: file('README.md', 144, 144), verdict: 'Not built', found: 'There is no field for it. An author could write it as a comment.' },
];

export const tally = (verdict: Verdict) => CLAIMS.filter((c) => c.verdict === verdict).length;
