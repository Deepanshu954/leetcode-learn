/**
 * How MongoDB indexes a list: one entry per element, and one "undefined" entry for an empty list.
 * With unique: true, no entry may belong to two different documents.
 */
export interface Person {
  name: string;
  solved: string[];
}

export const EMPTY = 'undefined';
export const entriesOf = (person: Person) => (person.solved.length ? [...new Set(person.solved)] : [EMPTY]);

/** The entry that would clash if `next` were stored, or null when it can be stored. */
export function clash(people: Person[], next: Person): string | null {
  const taken = new Set(people.filter((p) => p.name !== next.name).flatMap(entriesOf));
  return entriesOf(next).find((e) => taken.has(e)) ?? null;
}
