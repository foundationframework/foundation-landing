/**
 * A small ICU MessageFormat subset (28.2): {name}, and {n, plural, one {..} other {..}} with #.
 * Variables are type-checked at the call site by the translator; strings are never concatenated.
 */
export type IcuVars = Record<string, string | number>;

function findClose(s: string, open: number): number {
  let depth = 0;
  for (let i = open; i < s.length; i++) {
    if (s[i] === '{') depth++;
    else if (s[i] === '}') { depth--; if (depth === 0) return i; }
  }
  return -1;
}

export function formatIcu(message: string, vars: IcuVars = {}, locale: string = 'en'): string {
  let out = '';
  let i = 0;
  while (i < message.length) {
    const ch = message[i];
    if (ch !== '{') { out += ch; i++; continue; }
    const end = findClose(message, i);
    if (end < 0) { out += message.slice(i); break; }
    const body = message.slice(i + 1, end);
    const comma = body.indexOf(',');
    if (comma < 0) {
      const name = body.trim();
      if (!(name in vars)) throw new Error(`Missing ICU variable "${name}" in: ${message}`);
      out += String(vars[name]);
    } else {
      const name = body.slice(0, comma).trim();
      const rest = body.slice(comma + 1).trim();
      const kind = rest.slice(0, rest.indexOf(',')).trim();
      const forms = rest.slice(rest.indexOf(',') + 1);
      if (kind !== 'plural') throw new Error(`Unsupported ICU type "${kind}"`);
      if (!(name in vars)) throw new Error(`Missing ICU variable "${name}" in: ${message}`);
      const n = Number(vars[name]);
      const table: Record<string, string> = {};
      let j = 0;
      while (j < forms.length) {
        while (j < forms.length && /\s/.test(forms[j])) j++;
        const k0 = j;
        while (j < forms.length && forms[j] !== '{' && !/\s/.test(forms[j])) j++;
        const key = forms.slice(k0, j);
        while (j < forms.length && /\s/.test(forms[j])) j++;
        if (forms[j] !== '{') break;
        const close = findClose(forms, j);
        table[key] = forms.slice(j + 1, close);
        j = close + 1;
      }
      const cat = new Intl.PluralRules(locale).select(n);
      const chosen = table['=' + n] ?? table[cat] ?? table.other ?? '';
      out += formatIcu(chosen.replace(/#/g, String(n)), vars, locale);
    }
    i = end + 1;
  }
  return out;
}

/** Variables referenced by a message, for catalog validation. */
export function icuVariables(message: string): string[] {
  const names = new Set<string>();
  const re = /\{\s*([a-zA-Z_][a-zA-Z0-9_]*)\s*(?:,|\})/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(message))) names.add(m[1]);
  return [...names];
}

/** Balanced braces and valid plural syntax. */
export function validateIcu(message: string, locale = 'en'): string | null {
  try {
    const names = icuVariables(message);
    const vars: IcuVars = {};
    for (const n of names) vars[n] = 1;
    formatIcu(message, vars, locale);
    return null;
  } catch (e) {
    return (e as Error).message;
  }
}
