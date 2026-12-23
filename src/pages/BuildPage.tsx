import { BlockView } from '../components/Blocks';
import { Code } from '../components/Code';
import { Page } from '../components/Frame';
import { SystemMap } from '../components/SystemMap';
import { BUILD } from '../data/build';
import { PARTS } from '../data/parts';

/** One missing thing, the simplest idea, what the project adds, and the price. */
export function BuildPage({ id, route }: { id: number; route: string }) {
  const step = BUILD.find((s) => s.id === id)!;
  const before = BUILD.find((s) => s.id === id - 1)?.services ?? [];
  const added = step.services.filter((s) => !before.includes(s));
  return (
    <Page route={route} title={step.title} lead={step.problem}>
      <SystemMap label={`The project after step ${step.id}`} services={step.services} hops={step.hops} />
      {added.length > 0 && step.id > 1 && <p className="note">New on the map: {added.map((s) => PARTS[s].name).join(', ')}.</p>}
      <section className="section section-split">
        <div className="flow">
          <h2>The simplest idea</h2>
          <p>{step.simplest}</p>
          <h2>What the project adds</h2>
          <p>{step.add}</p>
          <h2>The price</h2>
          <ul>{step.costs.map((c) => <li key={c}>{c}</li>)}</ul>
          <BlockView block={{ type: 'links', paths: step.see }} />
        </div>
        <div className="beside flow"><Code of={step.code} /></div>
      </section>
    </Page>
  );
}
