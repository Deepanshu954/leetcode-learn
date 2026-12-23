/** Judge0's status ids (app/enumerations/status.rb in judge0/judge0). */
export const JUDGE_STATUS = {
  3: 'Accepted',
  4: 'Wrong Answer',
  5: 'Time Limit Exceeded',
  6: 'Compilation Error',
  11: 'Runtime Error (NZEC)',
} as const;
export type StatusId = keyof typeof JUDGE_STATUS;

export interface Outcome {
  status: 'accepted' | 'wrong' | 'error';
  passed: number;
  /** Whether the problem is added to the user's solved list. */
  solved: boolean;
}

/** The loop and the save in userSubmission.js, lines 57 to 95. */
export function asCommitted(tests: StatusId[]): Outcome {
  let status: Outcome['status'] = 'accepted';
  let passed = 0;
  for (const id of tests) {
    if (id === 3) passed++;
    else if (id === 4) status = 'error';
    else status = 'wrong';
  }
  return { status, passed, solved: true };
}

/** The same steps with the guide's two suggested fixes (see fixes.ts). */
export function withFixes(tests: StatusId[]): Outcome {
  let status: Outcome['status'] = 'accepted';
  let passed = 0;
  for (const id of tests) {
    if (id === 3) passed++;
    else if (id === 4) status = 'wrong';
    else status = 'error';
  }
  return { status, passed, solved: status === 'accepted' };
}
