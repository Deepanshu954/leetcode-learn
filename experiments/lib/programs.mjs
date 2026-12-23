// One small problem, "Add Two Numbers", and the programs submitted to it.
const js = (expression) => `const [a, b] = require("fs").readFileSync(0, "utf8").trim().split(/\\s+/).map(Number);\nconsole.log(${expression});`;

export const RIGHT = {
  javascript: js('a + b'),
  cpp: '#include <iostream>\nint main() { long long a, b; std::cin >> a >> b; std::cout << a + b; }',
  java: 'import java.util.*;\npublic class Main { public static void main(String[] args) { Scanner s = new Scanner(System.in); System.out.println(s.nextLong() + s.nextLong()); } }',
};
export const WRONG = js('a - b');
export const WRONG_ON_HIDDEN = js('a === 100 ? 0 : a + b');

export const PROGRAMS = [
  { name: 'Right answer', language: 'javascript', code: RIGHT.javascript },
  { name: 'Wrong answer', language: 'javascript', code: WRONG },
  { name: 'Too slow', language: 'javascript', code: 'while (true) {}' },
  { name: 'Does not compile', language: 'cpp', code: 'int main() { return x; }' },
  { name: 'Crashes', language: 'javascript', code: 'throw new Error("boom")' },
];

const visible = [{ input: '2 3', output: '5' }, { input: '10 20', output: '30' }];
export const hidden = [{ input: '1 1', output: '2' }, { input: '100 1', output: '101' }, { input: '-4 4', output: '0' }];

const base = { title: 'Add Two Numbers', description: 'Print the sum of two integers.', difficulty: 'easy', tags: 'array', hiddenTestCases: hidden };
const solutions = [
  { language: 'C++', completeCode: RIGHT.cpp },
  { language: 'Java', completeCode: RIGHT.java },
  { language: 'JavaScript', completeCode: RIGHT.javascript },
];

/** What components/AdminPanel.jsx posts: its own field names, tag values and language labels. */
export const fromForm = (over = {}) => ({
  ...base,
  visibleTestCases: visible.map((t) => ({ ...t, explanation: 'Add them.' })),
  startCode: ['C++', 'Java', 'JavaScript'].map((language) => ({ language, initialCode: '// start here' })),
  referenceSolution: solutions,
  ...over,
});

/** The same problem in the shape the running copy's schema accepts (spelling differs between the two copies). */
export const forDatabase = (spelling, over = {}) => ({
  ...base,
  visibleTestCases: visible.map((t) => ({ ...t, [spelling]: 'Add them.' })),
  startCode: ['cpp', 'java', 'javascript'].map((language) => ({ language, initialCode: `// ${language} starter` })),
  referenceSolution: solutions,
  ...over,
});
