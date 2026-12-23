import { Rich } from './Rich';
import { Tag, isTag } from './Tag';

export function Table({ head, rows, caption }: { head: string[]; rows: string[][]; caption?: string }) {
  return (
    <figure className="table">
      <div className="table-scroll" tabIndex={0} role="group" aria-label={caption ?? `Table: ${head.filter(Boolean).join(', ')}`}>
        <table className={`columns-${head.length}`}>
          <thead>
            <tr>{head.map((h, i) => (h ? <th key={i} scope="col">{h}</th> : <td key={i} />))}</tr>
          </thead>
          <tbody>
            {rows.map((row, i) => (
              <tr key={i}>
                {row.map((cell, j) => {
                  const content = isTag(cell) ? <Tag>{cell}</Tag> : <Rich>{cell}</Rich>;
                  return j === 0 ? <th key={j} scope="row">{content}</th> : <td key={j}>{content}</td>;
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {caption && <figcaption><Rich>{caption}</Rich></figcaption>}
    </figure>
  );
}
