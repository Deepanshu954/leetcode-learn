import { CLAIMS, tally } from './claims';
import { list, links, text } from './blocks';
import { database, judging, login } from './docs-core';
import { evidence, numbers, words } from './docs-reference';
import { tutor, video } from './docs-services';
import { architecture, backend, frontend, run } from './docs-system';
import { ISSUES } from './issues';
import type { Doc } from './types';

const readme: Doc = {
  id: 'readme',
  title: 'README against the code',
  lead: `The README makes ${CLAIMS.length} promises that can be checked. ${tally('Accepted')} of them are accepted.`,
  sections: [
    {
      title: 'The verdicts',
      blocks: [
        list(
          '**Accepted**: the project does what the README says.',
          '**Half right**: it does so partly, or only under some conditions.',
          '**Wrong answer**: it does something else.',
          '**Not built**: there is no code for it.',
        ),
        { type: 'claims' },
      ],
    },
    {
      title: 'Why this matters',
      blocks: [
        text('In an interview, the README is what people have read and the code is what they ask about. Know where the two differ, and say it first. “The README says Redis is a cache; in fact it only holds logged-out tokens, and here is where I would add a cache” is a much better sentence than being caught.'),
        links('/questions/15', '/docs/issues'),
      ],
    },
  ],
};

const issues: Doc = {
  id: 'issues',
  title: 'What is broken',
  lead: `${ISSUES.length} findings, most serious first, each with the lines it comes from.`,
  sections: [
    {
      title: 'The list',
      blocks: [
        text('Every entry was found by reading the code, and nearly all of them were then observed in the running project. Ten are explained step by step in the [bug lab](/lab), with a fix that was tested.'),
        { type: 'issues' },
      ],
    },
  ],
};

export const DOCS: Doc[] = [architecture, frontend, backend, database, login, judging, tutor, video, run, numbers, readme, issues, evidence, words];
