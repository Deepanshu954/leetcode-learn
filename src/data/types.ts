import type { CodeRef } from '../lib/source';

/** The five things the API talks to, top to bottom on the map. */
export type Service = 'mongo' | 'redis' | 'judge' | 'gemini' | 'cloudinary';
export type Place = 'browser' | 'api' | Service;

/** Line styles: a request is solid, an answer is dashed, a failure is dotted and red. */
export type Kind = 'call' | 'reply' | 'fail';

/**
 * Text fields may use `code`, **bold** and [a link](/path). Nothing else.
 * A table cell that is exactly a Verdict word is drawn as a verdict.
 */
export type Verdict = 'Accepted' | 'Half right' | 'Wrong answer' | 'Runtime error' | 'Not built';

export interface Part {
  id: Place;
  name: string;
  /** Second line in the box. */
  detail: string;
  /** What travels on its line when nothing is playing. */
  carries: string;
  job: string;
  why: string;
  instead: string;
  whenDown: string;
  code: CodeRef;
}

export interface Hop {
  from: Place;
  to: Place;
  /** A few words, drawn on the arrow. */
  label: string;
  kind: Kind;
}

export interface Step extends Hop {
  what: string;
  /** What travels, or what is stored. */
  data?: string;
  code?: CodeRef;
}

export interface Scenario {
  id: string;
  title: string;
  intro: string;
  down?: Service[];
  steps: Step[];
  takeaway: string;
}

export interface Lane {
  id: string;
  name: string;
}

export interface Message {
  from: string;
  to: string;
  text: string;
  kind: Kind;
}

export interface Collection {
  name: string;
  file: CodeRef;
  fields: { name: string; type: string; note?: string }[];
  indexes: string[];
}

export type Block =
  | { type: 'text'; text: string }
  | { type: 'list'; items: string[] }
  | { type: 'ordered'; items: string[] }
  | { type: 'table'; head: string[]; rows: string[][]; caption?: string }
  | { type: 'code'; code: CodeRef; caption?: string }
  /** Something that is not a file in the project: a command, a reply, stored data. */
  | { type: 'sample'; title: string; text: string }
  | { type: 'sequence'; title: string; lanes: Lane[]; messages: Message[] }
  | { type: 'map'; title: string; services: Service[]; hops?: Hop[]; down?: Service[] }
  | { type: 'schema'; collections: Collection[] }
  | { type: 'links'; paths: string[] }
  /** The README’s promises with their verdicts, and the list of known issues. */
  | { type: 'claims' }
  | { type: 'issues' };

export interface Section {
  title: string;
  blocks: Block[];
  /** Shown beside the text on wide screens. */
  beside?: Block[];
}

export interface Doc {
  id: string;
  title: string;
  lead: string;
  sections: Section[];
}

export interface BuildStep {
  id: number;
  title: string;
  problem: string;
  simplest: string;
  add: string;
  costs: string[];
  services: Service[];
  hops: Hop[];
  code: CodeRef;
  see: string[];
}

export interface LabCase {
  /** Also the id of its fix in fixes.ts. */
  id: string;
  title: string;
  /** Two or three words for the picker. */
  short: string;
  /** What someone does. The reader then guesses what happens. */
  situation: string;
  question: string;
  options: [string, string, string];
  answer: 0 | 1 | 2;
  code: CodeRef;
  why: string[];
  /** Observed values, taken from experiments/results.json. */
  before: string[];
  after: string[];
  catchIt: string;
  say: string;
}

export interface Question {
  id: number;
  title: string;
  say: string;
  visual: Block;
  remember: [string, string, string];
  deeper: string[];
  code: CodeRef[];
  followUps: { q: string; a: string }[];
  avoid: string;
}
