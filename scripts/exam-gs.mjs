#!/usr/bin/env node
// Copies the exam into Code.gs, so the teacher's script and sheet always match
// the page: the reading (READINGS_META), the total and what the exam is worth,
// and every word or phrase in bold with what it is graded on (the «Items» tab
// and the headers of the «Reading» tab). Then split the script again:
//
//   node scripts/exam-gs.mjs && node scripts/split-gs.mjs   (npm run gs)
//
// What the teacher listens for in each item (the pitch levels of the
// intonation, the sound, the stressed syllable) is private: the students are
// graded on it. The public Code.gs leaves it out. If the private key
// (key/key.mjs, never committed) is here, the teacher's own copy — with the
// pitch levels and a note for every item — is written to
// google-apps-script/private/ (also never committed); that is the one the
// teacher pastes.

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { READINGS, RESPONSES, READING_POINTS, TOTAL_POINTS, WEIGHT, itemsOf } from '../js/format.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SRC = join(ROOT, 'google-apps-script', 'Code.gs');
export const PRIVATE = join(ROOT, 'google-apps-script', 'private');
export const KEY_FILE = join(ROOT, 'key', 'key.mjs');

export const isFormula = (s) => /^[1-4](-[1-4])+(\/[1-4](-[1-4])+)*$/.test(s);
// Spaces around the slashes between thought groups (easier to read on the sheet).
const shown = (f) => f.replace(/\//g, ' / ');

export const metaRows = () => READINGS.map((r, i) => [r.id, RESPONSES[i].label, READING_POINTS[i]]);

// One row per word or phrase in bold: its number, the words, what it is graded on, its pitch
// levels (intonation only) and what to listen for (the last two only with the key).
export function itemRows(key = null) {
  return READINGS.flatMap((r) =>
    itemsOf(r).map((it, i) => {
      const e = key ? key[r.id][i] : [];
      return [it.n, it.words, it.category, e.filter(isFormula).map(shown).join('  or  '), e.filter((x) => !isFormula(x)).join('; ')];
    }),
  );
}

const rows = (list) => list.map((r) => `  ${JSON.stringify(r)},`).join('\n');

export function examBlock(key = null) {
  return [
    '/* exam:start */',
    '/* The exam, as the page shows it, and every word or phrase in bold with what it is graded on;',
    '   what to listen for only in the teacher’s copy. Made from js/format.js: npm run gs. */',
    `const READINGS_META = [\n${rows(metaRows())}\n];`,
    'const QUESTIONS = READINGS_META.map(function (r) { return r[0]; });',
    'const LABELS = {};',
    'const MAX = {};',
    'READINGS_META.forEach(function (r) { LABELS[r[0]] = r[1]; MAX[r[0]] = r[2]; });',
    `const TOTAL = ${TOTAL_POINTS};`,
    `const WEIGHT = ${WEIGHT};`,
    `const ITEMS = [\n${rows(itemRows(key))}\n];`,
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
  console.log(`Code.gs: ${itemRows().length} items (public: without what to listen for)`);
  if (existsSync(KEY_FILE)) {
    const { KEY } = await import(pathToFileURL(KEY_FILE).href);
    mkdirSync(PRIVATE, { recursive: true });
    writeFileSync(join(PRIVATE, 'Code.gs'), build(KEY));
    console.log('private/Code.gs: the teacher’s copy, with what to listen for in every item');
  } else {
    console.log('No key/key.mjs here: only the public Code.gs was made.');
  }
}
