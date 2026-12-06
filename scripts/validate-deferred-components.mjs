import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const appPath = path.join(root, 'src/App.tsx');
const appSource = await readFile(appPath, 'utf8');
const deferredComponents = [
  ...appSource.matchAll(/deferComponent\(\(\) => import\('([^']+)'\), '([^']+)'\)/g),
];

if (deferredComponents.length === 0) {
  throw new Error('No deferred components were found in src/App.tsx.');
}

for (const [, modulePath, exportName] of deferredComponents) {
  const absoluteModulePath = path.resolve(root, 'src', `${modulePath.slice(2)}.tsx`);
  const moduleSource = await readFile(absoluteModulePath, 'utf8');
  const exportedComponent = new RegExp(`\\bexport\\s+(?:const|function|class)\\s+${exportName}\\b`);
  if (!exportedComponent.test(moduleSource)) {
    throw new Error(`${modulePath} does not export the component '${exportName}' requested by deferComponent().`);
  }
  console.log(`Validated deferred component: ${exportName}`);
}

console.log(`Validated ${deferredComponents.length} deferred component exports.`);
