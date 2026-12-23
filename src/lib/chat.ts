/** ChatAi.jsx as a small machine: what the page shows, and what each request carries. */
export interface Message {
  role: 'user' | 'model';
  text: string;
}

export const GREETING: Message[] = [
  { role: 'model', text: 'Hi, How are you' },
  { role: 'user', text: 'I am Good' },
];

/**
 * As committed, the request is built from `messages`, the list React had when the page was last
 * drawn. The new question is only in the next drawing.
 */
export const requestAsCommitted = (shown: Message[], _question: string): Message[] => [...shown];

/** With the suggested fix, the list is built first and then used for both. */
export const requestWithFix = (shown: Message[], question: string): Message[] => [...shown, { role: 'user', text: question }];
