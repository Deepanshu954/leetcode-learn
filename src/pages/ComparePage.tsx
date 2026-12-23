import { Page } from '../components/Frame';
import { Sequence } from '../components/Sequence';
import { Table } from '../components/Table';
import { FIRST, LATER, LEAVE, NEXT, NOW, type Change } from '../data/compare';

const rows = (changes: Change[]) => changes.map((c) => [c.change, c.why, c.cost, c.effort]);
const HEAD = ['Change', 'Why', 'What it takes', 'Roughly'];

export function ComparePage({ route }: { route: string }) {
  return (
    <Page route={route} title="Now and next" lead="The project as it is, and what I would change, in order. Nothing on this page is in the code yet.">
      <section className="section flow">
        <h2>First, make it right</h2>
        <Table head={HEAD} rows={rows(FIRST)} />
      </section>
      <section className="section flow">
        <h2>Then, make it ready for a crowd</h2>
        <p>Today, one request does everything, from the click to the verdict. That is the simplest design and the right one to start with. Its limit is the judge: while Judge0 works, the browser, the connection and the API all wait together.</p>
        <Sequence title="Submit, now" {...NOW} />
        <p>With a queue, Submit only takes the order. A separate worker talks to the judge at the pace the judge allows, and a restart loses nothing, because the order is written down.</p>
        <Sequence title="Submit, with a queue" {...LATER} />
        <Table head={HEAD} rows={rows(NEXT)} />
      </section>
      <section className="section flow">
        <h2>What to leave alone</h2>
        <Table head={['Keep', 'Because']} rows={LEAVE.map((l) => [l.what, l.why])} />
      </section>
    </Page>
  );
}
