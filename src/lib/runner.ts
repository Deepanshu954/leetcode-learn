import type { StatusId } from './verdict';

/** Runs a JavaScript solution in a Web Worker the way Judge0 would: text in, text out, with a time limit. */
export interface TestCase {
  input: string;
  output: string;
}

export interface TestResult extends TestCase {
  status: StatusId;
  printed: string;
  /** The error, if the program crashed. */
  error: string | null;
  ms: number;
}

// Runs inside the worker. Only the two things a solution needs are there: reading input and printing.
const PROGRAM = `
self.onmessage = ({ data: { code, input } }) => {
  const printed = [];
  const print = (...values) => printed.push(values.map((v) => (typeof v === 'string' ? v : JSON.stringify(v))).join(' '));
  const fs = { readFileSync: () => input };
  const load = (name) => {
    if (name === 'fs' || name === 'node:fs') return fs;
    throw new Error("Cannot find module '" + name + "'");
  };
  try {
    new Function('require', 'console', 'self', 'postMessage', 'fetch', 'importScripts', code)(load, { log: print, error() {} });
    self.postMessage({ printed: printed.join('\\n'), error: null });
  } catch (error) {
    self.postMessage({ printed: printed.join('\\n'), error: String(error) });
  }
};`;

export const canRun = () => typeof Worker !== 'undefined' && typeof URL.createObjectURL === 'function';

function runOne(code: string, test: TestCase, limitMs: number): Promise<TestResult> {
  return new Promise((done) => {
    const address = URL.createObjectURL(new Blob([PROGRAM], { type: 'text/javascript' }));
    const worker = new Worker(address);
    const started = performance.now();
    const finish = (status: StatusId, printed: string, error: string | null) => {
      clearTimeout(timer);
      worker.terminate();
      URL.revokeObjectURL(address);
      done({ ...test, status, printed, error, ms: Math.round(performance.now() - started) });
    };
    const timer = setTimeout(() => finish(5, '', null), limitMs);
    worker.onmessage = ({ data }) => {
      if (data.error) finish(11, data.printed, data.error);
      else finish(data.printed.trimEnd() === test.output.trimEnd() ? 3 : 4, data.printed, null);
    };
    worker.onerror = (e) => finish(11, '', e.message);
    worker.postMessage({ code, input: test.input });
  });
}

export const runTests = (code: string, tests: TestCase[], limitMs = 1000) => Promise.all(tests.map((test) => runOne(code, test, limitMs)));

/** "Add Two Numbers": the same problem and tests as in the experiments. */
export const EXAMPLES: TestCase[] = [
  { input: '2 3', output: '5' },
  { input: '10 20', output: '30' },
];
export const HIDDEN: TestCase[] = [
  { input: '1 1', output: '2' },
  { input: '100 1', output: '101' },
  { input: '-4 4', output: '0' },
];

const reading = 'const [a, b] = require("fs")\n  .readFileSync(0, "utf8")\n  .trim().split(/\\s+/)\n  .map(Number);\n\n';
export const SAMPLES = [
  { id: 'right', name: 'Right', code: `${reading}console.log(a + b);` },
  { id: 'wrong', name: 'Wrong', code: `${reading}console.log(a - b);` },
  { id: 'slow', name: 'Never stops', code: `${reading}while (true) {}` },
  { id: 'crash', name: 'Crashes', code: `${reading}console.log(a.sum(b));` },
];
