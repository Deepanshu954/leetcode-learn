import { useId } from 'react';

/** Pick one of a few. Real radio buttons underneath, so the arrow keys work. */
export function Choice<T extends string | number>({ label, value, onChange, options, hideLabel = false }: { label: string; value: T; onChange: (value: T) => void; options: { value: T; text: string }[]; hideLabel?: boolean }) {
  const name = useId();
  return (
    <fieldset className="choice">
      <legend className={hideLabel ? 'unseen' : undefined}>{label}</legend>
      {options.map((o) => (
        <label key={o.value}>
          <input type="radio" name={name} checked={o.value === value} onChange={() => onChange(o.value)} />
          <span>{o.text}</span>
        </label>
      ))}
    </fieldset>
  );
}
