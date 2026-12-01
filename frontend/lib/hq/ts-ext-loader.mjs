// Lets `node --test` follow the extensionless imports Next already uses,
// including `@/` and `.tsx` (transpiled with the TypeScript compiler already in devDependencies).
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import ts from 'typescript';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const HAS_EXT = /\.(tsx|mts|cts|mjs|cjs|ts|js|json|css)$/;

function fileWithExt(abs) {
  for (const ext of ['.ts', '.tsx', '.js', '.mjs', '.cjs', '.json']) {
    if (existsSync(abs + ext)) return pathToFileURL(abs + ext).href;
  }
  return null;
}

export async function resolve(specifier, context, nextResolve) {
  if (specifier.startsWith('@/')) {
    const hit = fileWithExt(path.join(ROOT, specifier.slice(2)));
    if (hit) return { url: hit, shortCircuit: true };
  }
  if ((specifier.startsWith('./') || specifier.startsWith('../')) && !HAS_EXT.test(specifier) && context.parentURL?.startsWith('file:')) {
    const abs = path.resolve(path.dirname(fileURLToPath(context.parentURL)), specifier);
    const hit = fileWithExt(abs);
    if (hit) return { url: hit, shortCircuit: true };
  }
  return nextResolve(specifier, context);
}

export async function load(url, context, nextLoad) {
  if (url.startsWith('file:') && url.endsWith('.tsx')) {
    const source = readFileSync(fileURLToPath(url), 'utf8');
    const { outputText } = ts.transpileModule(source, {
      compilerOptions: {
        target: ts.ScriptTarget.ES2022,
        module: ts.ModuleKind.ESNext,
        jsx: ts.JsxEmit.ReactJSX,
        esModuleInterop: true,
      },
      fileName: url,
    });
    return { format: 'module', source: outputText, shortCircuit: true };
  }
  return nextLoad(url, context);
}
