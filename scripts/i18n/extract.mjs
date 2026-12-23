// Collects every Chinese source message (msgid) from the code base.
// Used by tests/i18n.test.js to guarantee that th/en catalogs stay complete.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import ts from 'typescript';

export const CJK = /[\u3400-\u9fff]/;

export function walkFiles(dir, exts, out = []) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) walkFiles(path, exts, out);
    else if (exts.some(e => name.endsWith(e))) out.push(path);
  }
  return out;
}

/** JS / TS / TSX: string literals, templates (`a${b}` -> "a{0}") and JSX text. */
export function extractScript(path) {
  const source = ts.createSourceFile(
    path,
    readFileSync(path, 'utf8'),
    ts.ScriptTarget.Latest,
    true,
    path.endsWith('.tsx') ? ts.ScriptKind.TSX : path.endsWith('.ts') ? ts.ScriptKind.TS : ts.ScriptKind.JS
  );
  const found = new Set();
  const add = text => {
    if (CJK.test(text)) found.add(text);
  };
  const visit = node => {
    if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) add(node.text);
    else if (ts.isTemplateExpression(node)) {
      add(node.head.text + node.templateSpans.map((s, i) => `{${i}}${s.literal.text}`).join(''));
    } else if (ts.isJsxText(node)) add(node.text.trim());
    ts.forEachChild(node, visit);
  };
  visit(source);
  return found;
}

/**
 * Java: `"文本" + value + "文本"` -> "文本{0}文本". Only looks inside user-facing calls
 * (listed in `calls`), or everywhere when `calls` is null.
 */
export function extractJava(path, calls = null) {
  const text = readFileSync(path, 'utf8');
  const found = new Set();
  const scan = body => {
    let template = '';
    let index = 0;
    let depth = 0;
    let gap = false;
    const flush = () => {
      if (CJK.test(template)) found.add(template);
      template = '';
      index = 0;
      gap = false;
    };
    for (let i = 0; i < body.length; i++) {
      const ch = body[i];
      if (ch === '"') {
        let value = '';
        for (i++; body[i] !== '"'; i++) {
          if (body[i] === '\\') {
            i++;
            value += body[i] === 'n' ? '\n' : body[i];
          } else value += body[i];
        }
        if (depth > 0) {
          if (CJK.test(value)) found.add(value);
          continue;
        }
        if (gap) template += `{${index++}}`;
        gap = false;
        template += value;
      } else if (ch === '(') depth++;
      else if (ch === ')') depth--;
      else if (depth <= 0 && /[,;?:{}]/.test(ch)) {
        if (gap && template) template += `{${index++}}`;
        flush();
      } else if (depth <= 0 && /[\w]/.test(ch)) gap = true;
    }
    if (gap && template) template += `{${index++}}`;
    flush();
  };
  if (!calls) {
    for (const m of text.matchAll(/"(?:[^"\\\n]|\\.)*"/g)) {
      const value = JSON.parse(m[0].replace(/\\'/g, "'"));
      if (CJK.test(value)) found.add(value);
    }
    return found;
  }
  for (const m of text.matchAll(calls)) {
    let depth = 1;
    let i = m.index + m[0].length;
    const start = i;
    for (let quoted = false; i < text.length && depth > 0; i++) {
      if (text[i] === '"' && text[i - 1] !== '\\') quoted = !quoted;
      if (quoted) continue;
      if (text[i] === '(') depth++;
      else if (text[i] === ')') depth--;
    }
    scan(text.slice(start, i - 1));
  }
  return found;
}
