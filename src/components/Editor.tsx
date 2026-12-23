import { SAMPLES } from '../lib/runner';

/** A small text box for a solution, with four programs to start from. */
export function Editor({ code, onChange, rows = 9 }: { code: string; onChange: (code: string) => void; rows?: number }) {
  return (
    <div className="editor">
      <div className="editor-samples" role="group" aria-label="Start from">
        {SAMPLES.map((s) => (
          <button key={s.id} type="button" aria-pressed={s.code === code} onClick={() => onChange(s.code)}>{s.name}</button>
        ))}
      </div>
      <textarea aria-label="Your solution, in JavaScript" value={code} rows={rows} spellCheck={false} autoCapitalize="off" autoCorrect="off" onChange={(e) => onChange(e.target.value)} />
    </div>
  );
}
