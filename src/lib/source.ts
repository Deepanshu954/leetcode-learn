import excerpts from '../data/excerpts.json';

/** The project this guide explains, pinned to the commit it was written against. */
export const REPO_URL = 'https://github.com/anirudh0510/Leetcode_project';
export const COMMIT = '5da2eee269dba2b9a1833b0e03b7756e676e5f6e';

/** A range of lines in the project. The text itself is never typed by hand: see scripts/excerpts.mjs. */
export interface CodeRef {
  path: string;
  from: number;
  to: number;
}

/** A backend file. */
export const be = (name: string, from: number, to = from): CodeRef => ({ path: `Day09/src/${name}`, from, to });
/** A frontend file. */
export const fe = (name: string, from: number, to = from): CodeRef => ({ path: `09frontend/src/${name}`, from, to });
/** Any other file, from the root of the project. */
export const file = (path: string, from: number, to = from): CodeRef => ({ path, from, to });

export const refKey = (r: CodeRef) => `${r.path}#${r.from}-${r.to}`;

export function excerpt(r: CodeRef): string {
  const text = (excerpts as Record<string, string>)[refKey(r)];
  if (text === undefined) throw new Error(`No excerpt for ${refKey(r)}. Run: npm run excerpts`);
  return text;
}

export const sourceUrl = (r: CodeRef) => `${REPO_URL}/blob/${COMMIT}/${r.path}#L${r.from}-L${r.to}`;
export const fileName = (path: string) => path.split('/').at(-1)!;
export const lineLabel = (r: CodeRef) => (r.from === r.to ? `line ${r.from}` : `lines ${r.from} to ${r.to}`);
