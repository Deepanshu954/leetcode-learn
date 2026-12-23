import type { CodeRef } from '../lib/source';
import type { Block, Lane, Message } from './types';

/** Short names for the blocks a page is made of, so the content files read like an outline. */
export const text = (value: string): Block => ({ type: 'text', text: value });
export const list = (...items: string[]): Block => ({ type: 'list', items });
export const ordered = (...items: string[]): Block => ({ type: 'ordered', items });
export const table = (head: string[], rows: string[][], caption?: string): Block => ({ type: 'table', head, rows, caption });
export const code = (ref: CodeRef, caption?: string): Block => ({ type: 'code', code: ref, caption });
export const sample = (title: string, value: string): Block => ({ type: 'sample', title, text: value });
export const links = (...paths: string[]): Block => ({ type: 'links', paths });
export const sequence = (title: string, lanes: Lane[], messages: Message[]): Block => ({ type: 'sequence', title, lanes, messages });

export const call = (from: string, to: string, value: string): Message => ({ from, to, text: value, kind: 'call' });
export const reply = (from: string, to: string, value: string): Message => ({ from, to, text: value, kind: 'reply' });
export const fail = (from: string, to: string, value: string): Message => ({ from, to, text: value, kind: 'fail' });

export const LANES = {
  browser: { id: 'browser', name: 'Browser' },
  api: { id: 'api', name: 'API' },
  mongo: { id: 'mongo', name: 'MongoDB' },
  redis: { id: 'redis', name: 'Redis' },
  judge: { id: 'judge', name: 'Judge0' },
  gemini: { id: 'gemini', name: 'Gemini' },
  cloudinary: { id: 'cloudinary', name: 'Cloudinary' },
} satisfies Record<string, Lane>;
