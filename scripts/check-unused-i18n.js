/* Dev helper: lists translation keys no screen uses. */
const fs = require('fs');
const path = require('path');

const files = [];
(function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full);
    else if (/\.tsx?$/.test(entry.name)) files.push(full);
  }
})('src');
files.push('App.tsx');

const source = files
  .filter((file) => !file.includes('translations.ts'))
  .map((file) => fs.readFileSync(file, 'utf8'))
  .join('\n');

const i18n = fs.readFileSync('src/i18n/translations.ts', 'utf8');
const block = i18n.slice(i18n.indexOf('const en = {'), i18n.indexOf('export type TranslationKey'));
const keys = [...block.matchAll(/^ {2}([A-Za-z0-9_]+):/gm)].map((match) => match[1]);

const unused = keys.filter((key) => !source.includes(`'${key}'`) && !source.includes(`"${key}"`));
console.log(`${keys.length} keys, unused: ${unused.join(', ') || 'none'}`);
