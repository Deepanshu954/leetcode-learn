/** Just enough colouring for JavaScript and JSX: comments, strings, keywords, numbers. */
export type TokenKind = 'comment' | 'string' | 'word' | 'number' | 'plain';
export interface Token {
  kind: TokenKind;
  text: string;
}

const PATTERN = new RegExp(
  [
    '(?<comment>\\/\\/[^\\n]*|\\/\\*[\\s\\S]*?\\*\\/)',
    '(?<string>`(?:\\\\[\\s\\S]|[^`\\\\])*`|"(?:\\\\.|[^"\\\\\\n])*"|\'(?:\\\\.|[^\'\\\\\\n])*\')',
    '(?<word>\\b(?:async|await|break|case|catch|const|default|else|export|extends|finally|for|from|function|if|import|in|let|new|null|of|return|switch|throw|true|false|try|typeof|undefined|while)\\b)',
    '(?<number>\\b\\d[\\d_.]*\\b)',
  ].join('|'),
  'g',
);

/** The tokens of each line. */
export function highlight(code: string): Token[][] {
  const lines: Token[][] = [[]];
  const add = (kind: TokenKind, text: string) =>
    text.split('\n').forEach((part, i) => {
      if (i > 0) lines.push([]);
      if (part) lines.at(-1)!.push({ kind, text: part });
    });
  let at = 0;
  for (const match of code.matchAll(PATTERN)) {
    add('plain', code.slice(at, match.index));
    const kind = (Object.entries(match.groups!).find(([, value]) => value !== undefined)?.[0] ?? 'plain') as TokenKind;
    add(kind, match[0]);
    at = match.index + match[0].length;
  }
  add('plain', code.slice(at));
  return lines;
}
