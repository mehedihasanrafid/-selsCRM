import { readFile } from 'node:fs/promises';
import ts from 'typescript';

const cache = new Map();
async function moduleUrl(url) {
  if (cache.has(url.href)) return cache.get(url.href);
  const pending = (async () => {
    const source = await readFile(url, 'utf8');
    let code = ts.transpileModule(source, { fileName: url.pathname, compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2020, jsx: ts.JsxEmit.React } }).outputText;
    const parsed = ts.createSourceFile('module.js', code, ts.ScriptTarget.Latest, true, ts.ScriptKind.JS);
    const replacements = [];
    for (const node of parsed.statements) {
      const specifier = node.moduleSpecifier;
      if (!specifier || !ts.isStringLiteral(specifier) || !specifier.text.startsWith('.')) continue;
      const dependency = new URL(specifier.text.endsWith('.ts') ? specifier.text : `${specifier.text}.ts`, url);
      replacements.push({ start: specifier.getStart(parsed), end: specifier.end, value: JSON.stringify(await moduleUrl(dependency)) });
    }
    for (const replacement of replacements.reverse()) code = code.slice(0, replacement.start) + replacement.value + code.slice(replacement.end);
    return `data:text/javascript;base64,${Buffer.from(code).toString('base64')}`;
  })();
  cache.set(url.href, pending);
  return pending;
}

export async function loadTs(url) { return import(await moduleUrl(url)); }
