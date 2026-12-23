/** The two password rules a sign-up meets, one after the other. */
export interface Rule {
  text: string;
  ok: boolean;
}

/** Signup.jsx: z.string().min(8). */
export const formRules = (password: string): Rule[] => [{ text: 'At least 8 characters', ok: password.length >= 8 }];

const SYMBOL = /[-#!$@£%^&*()_+|~=`{}[\]:";'<>?,./\\ ]/;

/** validator.js on the server: isStrongPassword with the library's default options. */
export const serverRules = (password: string): Rule[] => [
  { text: 'At least 8 characters', ok: password.length >= 8 },
  { text: 'A lowercase letter', ok: /[a-z]/.test(password) },
  { text: 'An uppercase letter', ok: /[A-Z]/.test(password) },
  { text: 'A number', ok: /[0-9]/.test(password) },
  { text: 'A symbol', ok: SYMBOL.test(password) },
];

export const passes = (rules: Rule[]) => rules.every((r) => r.ok);
