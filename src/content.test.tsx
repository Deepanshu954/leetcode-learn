import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import results from '../experiments/results.json';
import App, { Screen } from './App';
import excerpts from './data/excerpts.json';
import { FIXES } from './data/fixes';
import { ISSUES } from './data/issues';
import { LAB } from './data/lab';
import { PAGES } from './data/nav';
import { QUESTIONS } from './data/questions';
import { SCENARIOS } from './data/scenarios';
import { COMMIT } from './lib/source';

/** The project itself is the source of truth. REPO_DIR points at a clone of it. */
const ROOT = resolve(import.meta.dirname, '..');
const PROJECT = resolve(process.env.REPO_DIR ?? join(ROOT, '../Leetcode_project'));
const project = (path: string) => readFileSync(join(PROJECT, path), 'utf8');
const paths = PAGES.map((p) => p.path);

beforeEach(() => {
  localStorage.clear();
  window.location.hash = '';
  window.scrollTo = () => {};
});
afterEach(cleanup);

describe('the project', () => {
  it('is the commit this guide was written against', () => {
    expect(existsSync(join(PROJECT, 'Day09/src/index.js')), `no project at ${PROJECT}, set REPO_DIR`).toBe(true);
    expect(execFileSync('git', ['-C', PROJECT, 'rev-parse', 'HEAD']).toString().trim()).toBe(COMMIT);
    expect(results.commit).toBe(COMMIT);
  });

  it.each(Object.entries(excerpts))('%s is copied exactly', (key, text) => {
    const [, path, from, to] = /^(.+)#(\d+)-(\d+)$/.exec(key)!;
    expect(project(path).split('\n').slice(Number(from) - 1, Number(to)).join('\n')).toBe(text);
  });

  it('keeps its credentials out of this repository', () => {
    const secrets: string[] = [];
    if (existsSync(join(PROJECT, 'Day09/.env'))) {
      for (const line of project('Day09/.env').split('\n')) {
        const value = line.slice(line.indexOf('=') + 1).trim().replace(/^["']|["']$/g, '');
        secrets.push(value, ...(/:\/\/([^:]+):([^@]+)@([^/?]+)/.exec(value)?.slice(1) ?? []));
      }
    }
    for (const [, value] of project('Day09/src/utils/problemUtility.js').matchAll(/-key":\s*"([^"]+)"/g)) secrets.push(value);
    for (const [, value] of project('Day09/src/config/redis.js').matchAll(/host:\s*"([^"]+)"/g)) secrets.push(value);
    const known = secrets.filter((s) => s.length >= 6);
    const files = execFileSync('git', ['-C', ROOT, 'ls-files', '--cached', '--others', '--exclude-standard']).toString().trim().split('\n');
    // Only file names are reported, never the value that was found.
    const leaks = files.filter((f) => existsSync(join(ROOT, f)) && known.some((s) => readFileSync(join(ROOT, f), 'utf8').includes(s)));
    expect(leaks).toEqual([]);
  });
});

describe('every page', () => {
  it.each(paths)('%s renders, and its links lead somewhere', (path) => {
    const errors = vi.spyOn(console, 'error').mockImplementation(() => {});
    const { container } = render(<Screen route={path} />);
    expect(container.querySelectorAll('h1')).toHaveLength(1);
    for (const a of container.querySelectorAll<HTMLAnchorElement>('a[href^="#/"]')) expect(paths, `link on ${path}`).toContain(a.getAttribute('href')!.slice(1));
    expect(container.textContent, 'left-over markup').not.toMatch(/\*\*|\]\(\//);
    expect(errors).not.toHaveBeenCalled();
    errors.mockRestore();
  });
});

describe('content', () => {
  it('has ten bugs, each with a fix that was measured', () => {
    expect(LAB.map((b) => b.id).sort()).toEqual(FIXES.map((f) => f.id).sort());
    for (const bug of LAB) expect(bug.before.join()).not.toBe(bug.after.join());
  });

  it('has fifteen answers that fit into a minute', () => {
    expect(QUESTIONS.map((q) => q.id)).toEqual(Array.from({ length: 15 }, (_, i) => i + 1));
    for (const q of QUESTIONS) expect(q.say.split(/\s+/).length, `question ${q.id}`).toBeLessThanOrEqual(130);
  });

  it('lists the issues by severity', () => {
    const order = ISSUES.map((i) => ['High', 'Medium', 'Low'].indexOf(i.severity));
    expect(order).toEqual([...order].sort());
  });

  it('keeps labels short enough for the map', () => {
    for (const s of SCENARIOS) for (const step of s.steps) expect(step.label.length, `${s.id}: ${step.label}`).toBeLessThanOrEqual(26);
  });
});

describe('using it', () => {
  it('goes from page to page, remembers what was read, and survives an unknown address', async () => {
    window.location.hash = '/nowhere';
    render(<App />);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Press Submit.');
    fireEvent.keyDown(window, { key: 'ArrowRight' });
    fireEvent(window, new HashChangeEvent('hashchange'));
    await waitFor(() => expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Architecture'));
    expect(document.title).toContain('Architecture');
    expect(JSON.parse(localStorage.getItem('leetcode-learn:pages')!)).toEqual(['/', '/docs/architecture']);
  });

  it('shows the explanation of a bug only after a guess', () => {
    render(<Screen route="/lab" />);
    expect(screen.queryByText('How to catch it')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: LAB[0].options[2] }));
    expect(screen.getByText('How to catch it')).toBeInTheDocument();
    expect(screen.getByText(/0 of 1 guessed right/)).toBeInTheDocument();
  });

  it('steps through a request', () => {
    render(<Screen route="/architecture" />);
    fireEvent.click(screen.getByLabelText('MongoDB goes away'));
    fireEvent.click(screen.getByRole('button', { name: 'Next step' }));
    expect(screen.getByText(/keeps trying for 30 seconds/)).toBeInTheDocument();
  });
});
