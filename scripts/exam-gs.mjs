#!/usr/bin/env node
// Copies the exam into Code.gs, so the teacher's script and sheet always match
// the page: the readings (READINGS_META), the total and what the exam is worth,
// and every sentence with its pattern (the «Patterns» tab and the headers of
// each reading's tab). Then split the script again:
//
//   node scripts/exam-gs.mjs && node scripts/split-gs.mjs   (npm run gs)
//
// The pitch levels of the sentences are private: the students are graded on
// saying them. The public Code.gs leaves them out. If the private key
// (key/key.mjs, never committed) is here, the teacher's own copy — with the
// levels and a note for each sentence — is written to google-apps-script/private/
// (also never committed); that is the one the teacher pastes.

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { READINGS, READING_POINTS, TOTAL_POINTS, WEIGHT, caps } from '../js/format.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SRC = join(ROOT, 'google-apps-script', 'Code.gs');
export const PRIVATE = join(ROOT, 'google-apps-script', 'private');
export const KEY_FILE = join(ROOT, 'key', 'key.mjs');

export const isFormula = (s) => /^[1-4](-[1-4])+(\/[1-4](-[1-4])+)*$/.test(s);
// Spaces around the slashes between thought groups (easier to read on the sheet).
const shown = (f) => f.replace(/\//g, ' / ');

export const metaRows = () => READINGS.map((r, i) => [r.id, `Reading ${r.n}`, READING_POINTS[i]]);

// One row per sentence: reading, item, the sentence, its pattern, its pitch levels and a note
// (the last two only with the key).
export function patternRows(key = null) {
  return READINGS.flatMap((r) =>
    r.sentences.map((s, i) => {
      const e = key ? key[r.id][i] : [];
      return [`Reading ${r.n}`, i + 1, caps(s.text), s.label, e.filter(isFormula).map(shown).join('  or  '), e.filter((x) => !isFormula(x)).join('; ')];
    }),
  );
}

const rows = (list) => list.map((r) => `  ${JSON.stringify(r)},`).join('\n');

export function examBlock(key = null) {
  const pr = patternRows(key);
  const per = READINGS.map((r) => pr.filter(([reading]) => reading === `Reading ${r.n}`));
  const names = per.map((_, i) => `PATTERNS_${i + 1}`);
  return [
    '/* exam:start */',
    '/* The exam, as the page shows it. Made from js/format.js: npm run gs. */',
    `const READINGS_META = [\n${rows(metaRows())}\n];`,
    'const QUESTIONS = READINGS_META.map(function (r) { return r[0]; });',
    'const LABELS = {};',
    'const MAX = {};',
    'READINGS_META.forEach(function (r) { LABELS[r[0]] = r[1]; MAX[r[0]] = r[2]; });',
    `const TOTAL = ${TOTAL_POINTS};`,
    `const WEIGHT = ${WEIGHT};`,
    '',
    '/* ✂ */',
    '',
    '/* Every sentence and its pattern (the «Patterns» tab and the headers of each reading’s tab);',
    '   the pitch levels only in the teacher’s copy. */',
    ...per.map((list, i) => `const ${names[i]} = [\n${rows(list)}\n];`),
    '',
    `function patternRows_() {\n  return [].concat(${names.join(', ')});\n}`,
    '/* exam:end */',
  ].join('\n');
}

export const EXAM_RE = /\/\* exam:start \*\/[\s\S]*?\/\* exam:end \*\//;

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const code = readFileSync(SRC, 'utf8');
  if (!EXAM_RE.test(code)) throw new Error('the exam block (exam:start … exam:end) is not in Code.gs');
  // A function as the replacement: the text could have "$", which replace() would read as a pattern.
  const build = (key) => code.replace(EXAM_RE, () => examBlock(key));
  writeFileSync(SRC, build(null));
  console.log(`Code.gs: ${patternRows().length} sentences (public: without the pitch levels)`);
  if (existsSync(KEY_FILE)) {
    const { KEY } = await import(pathToFileURL(KEY_FILE).href);
    mkdirSync(PRIVATE, { recursive: true });
    writeFileSync(join(PRIVATE, 'Code.gs'), build(KEY));
    console.log('private/Code.gs: the teacher’s copy, with the pitch levels of every sentence');
  } else {
    console.log('No key/key.mjs here: only the public Code.gs was made.');
  }
}
