import { useState } from 'react';
import { Code, FixView } from '../components/Code';
import { Page } from '../components/Frame';
import { Rich } from '../components/Rich';
import { Table } from '../components/Table';
import { fixById } from '../data/fixes';
import { LAB, SMALLER } from '../data/lab';
import type { LabCase } from '../data/types';
import { useGuesses } from '../lib/progress';
import { to } from '../lib/router';

function Case({ bug, guess, onGuess }: { bug: LabCase; guess: number | undefined; onGuess: (option: number) => void }) {
  const open = guess !== undefined;
  const right = guess === bug.answer;
  return (
    <section className="flow" aria-labelledby="bug-title">
      <h2 id="bug-title">{open ? bug.title : bug.short}</h2>
      <div className="section-split section-tight">
        <div className="flow">
          <p><Rich>{bug.situation}</Rich></p>
          <fieldset className="guess" disabled={open}>
            <legend>{bug.question}</legend>
            {bug.options.map((option, i) => (
              <button key={option} type="button" className="guess-option" data-state={!open ? undefined : i === bug.answer ? 'right' : i === guess ? 'wrong' : 'other'} onClick={() => onGuess(i)}>
                <Rich>{option}</Rich>
                {open && i === bug.answer && <span className="guess-sign">what happens</span>}
                {open && i === guess && !right && <span className="guess-sign">your guess</span>}
              </button>
            ))}
          </fieldset>
          <div aria-live="polite" className="flow">
            {open && (
              <>
                <p className="guess-result">{right ? 'Right.' : 'Not quite.'} Here is why.</p>
                <ul className="why">{bug.why.map((w) => <li key={w}><Rich>{w}</Rich></li>)}</ul>
              </>
            )}
          </div>
        </div>
        <div className="beside flow"><Code of={bug.code} /></div>
      </div>
      {open && (
        <>
          <div className="measured">
            <div>
              <h3>As committed</h3>
              <ul>{bug.before.map((b) => <li key={b}><Rich>{b}</Rich></li>)}</ul>
            </div>
            <div>
              <h3>With the suggested fix</h3>
              <ul>{bug.after.map((a) => <li key={a}><Rich>{a}</Rich></li>)}</ul>
            </div>
          </div>
          <h3>The suggested fix <small>(not in the project)</small></h3>
          <FixView fix={fixById(bug.id)} />
          <div className="two">
            <div className="flow">
              <h3>How to catch it</h3>
              <p><Rich>{bug.catchIt}</Rich></p>
            </div>
            <div className="flow">
              <h3>How to tell it</h3>
              <blockquote>{bug.say}</blockquote>
            </div>
          </div>
        </>
      )}
    </section>
  );
}

/** Ten real bugs. Guess first, then see what the running project did. */
export function LabPage({ route }: { route: string }) {
  const [guesses, setGuesses] = useGuesses();
  const [id, setId] = useState(() => LAB.find((b) => guesses[b.id] === undefined)?.id ?? LAB[0].id);
  const index = LAB.findIndex((b) => b.id === id);
  const bug = LAB[index];
  const next = LAB[(index + 1) % LAB.length];
  const answered = LAB.filter((b) => guesses[b.id] !== undefined);
  const correct = answered.filter((b) => guesses[b.id] === b.answer).length;
  return (
    <Page route={route} title="Bug lab" lead="Ten bugs that are in the project today. Read the situation, guess what happens, and then see what did happen when it was tried.">
      <div className="lab-picker" role="group" aria-label="The ten bugs">
        {LAB.map((b, i) => (
          <button key={b.id} type="button" className="button" aria-pressed={b.id === id} data-state={guesses[b.id] === undefined ? undefined : guesses[b.id] === b.answer ? 'right' : 'wrong'} onClick={() => setId(b.id)}>
            {i + 1}. {b.short}
          </button>
        ))}
      </div>
      <p className="note" aria-live="polite">
        {answered.length === 0 ? 'Nothing guessed yet.' : `${correct} of ${answered.length} guessed right.`}{' '}
        {answered.length > 0 && <button type="button" className="link" onClick={() => { setGuesses({}); setId(LAB[0].id); }}>Start over</button>}
      </p>
      <Case key={bug.id} bug={bug} guess={guesses[bug.id]} onGuess={(option) => setGuesses({ ...guesses, [bug.id]: option })} />
      {guesses[bug.id] !== undefined && (
        <p className="next-bug"><button type="button" className="button button-main" onClick={() => { setId(next.id); document.querySelector('.lab-picker')?.scrollIntoView(); }}>Next bug: {next.short}</button></p>
      )}
      <section className="section flow">
        <h2>Seven smaller ones</h2>
        <Table head={['Do this', 'What happens', 'What would help']} rows={SMALLER} />
        <p>The complete list is on the page <a href={to('/docs/issues')}>What is broken</a>. How all of this was tried is described under <a href={to('/docs/evidence')}>How this was checked</a>.</p>
      </section>
    </Page>
  );
}
