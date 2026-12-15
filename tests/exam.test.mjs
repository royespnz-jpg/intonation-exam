import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import {
  READINGS, PATTERNS, RESPONSES, CLOCK, PREP, RESPONSE, MAX_RECORDING, READING_POINTS, TOTAL_POINTS, WEIGHT,
  INTRO, intro, directions, duration, buildTimeline, timedSeconds, aboutMinutes, resumeIndex, plain, bold, caps, itemsOf,
} from '../js/format.js';
import { fmt } from '../js/clock.js';
import { KEY_FILE, isFormula } from '../scripts/exam-gs.mjs';
import { syllablesOf } from './syllables.mjs';

const repeated = (list) => list.filter((x, i) => list.indexOf(x) !== i);
const [READING] = READINGS;
const text = READING.paragraphs.join(' ');
// The sentences of the text, as it is read (“patterns...nothing.” is one).
const sentences = plain(text).split(/(?<=[.?!][”’]?)\s+/);

test('one page: a text to read aloud, with one minute to prepare and two to read', () => {
  assert.equal(CLOCK, true);
  assert.equal(PREP, 60);
  assert.equal(RESPONSE, 120);
  assert.equal(READINGS.length, 1);
  const steps = buildTimeline();
  assert.deepEqual(steps.map((s) => `${s.type}:${s.reading || ''}:${s.seconds || ''}`), ['intro::', 'part:r1:', 'prep:r1:60', 'response:r1:120']);
  assert.equal(timedSeconds(steps), 180);
  assert.equal(aboutMinutes(steps), 4);
  assert.deepEqual(RESPONSES.map((r) => [r.id, r.label]), [['r1', 'Reading']]);
  // A point for each word or phrase in bold said well: 25 points, worth 5 % of the course.
  assert.deepEqual(READING_POINTS, [25]);
  assert.equal(TOTAL_POINTS, 25);
  assert.equal(WEIGHT, 5);
});

test('the directions say the clocks and what is graded', () => {
  assert.equal(INTRO, intro(true));
  assert.match(INTRO, /^This is the intonation exam\. You will read aloud one text\. The reading is worth 25 points: the underlined sentences and phrases are the ones that will be evaluated, one point each, for their intonation\./);
  assert.ok(intro(false).includes('The reading is worth 25 points'), 'with the clock off too');
  assert.match(INTRO, /You will have one minute to prepare and two minutes to read the text aloud\. The exam runs by itself\./);
  assert.match(directions(READING), /take care with the intonation of the underlined sentences and phrases: they are the ones evaluated\. You will have one minute to prepare\. Then you will have two minutes to read the text aloud\.$/);
  assert.deepEqual([60, 50, 90, 120, 300, 600].map(duration), ['one minute', '50 seconds', '90 seconds', 'two minutes', 'five minutes', '10 minutes']);
  const steps = buildTimeline();
  assert.equal(steps[0].say, INTRO);
  assert.match(steps[1].say, /^Reading\. In this part, you will read aloud the text on the screen\./);
  assert.equal(steps[2].say, 'Begin preparing now.');
  assert.equal(steps[3].say, 'Begin reading aloud now.');
  // The sheet keeps the text, the words in bold in capitals.
  assert.match(steps[3].prompt, /^“THERE MUST BE ANOTHER WAY,” I told myself, discouraged\. I had spent .* audio track, TRYING TO IMITATE IT AS CLOSELY AS POSSIBLE\. /);
  assert.match(steps[3].prompt, / FOR INTONATION PATTERNS\.\.\.NOTHING\. .* READY\? LET’S GET STARTED\.$/);
});

test('with the clock off (the switch in format.js), nothing is timed and the directions say the buttons', () => {
  const steps = buildTimeline({ clock: false });
  assert.ok(steps.every((s) => !('seconds' in s)));
  assert.equal(timedSeconds(steps), 0);
  assert.equal(aboutMinutes(), 4);
  assert.deepEqual(steps.filter((s) => s.type === 'response').map((s) => s.say), ['']);
  assert.match(intro(false), /press Start recording and read the text aloud; when you finish, press Stop recording\./);
  for (const s of steps) assert.doesNotMatch(s.say, /\d+ seconds|minutes?\b|time is up|runs by itself/i, s.say);
  assert.ok(MAX_RECORDING >= 4 * RESPONSE);
});

test('25 thought groups in bold, each graded on its intonation pattern', () => {
  for (const p of READING.paragraphs) assert.equal(p.split('**').length % 2, 1, `unbalanced ** in: ${p}`);
  const items = itemsOf(READING);
  assert.equal(items.length, 25);
  assert.equal(READING.items.length, bold(text).length, 'the pattern of each group in bold, one for each');
  // The manual's patterns, as the practice names them; every one of them in the text.
  assert.deepEqual(PATTERNS, ['Statement', 'Command', 'Yes-no question', 'Nonfinal: closely connected', 'Nonfinal: suspense', 'Series with and']);
  assert.ok(READING.items.every((x) => PATTERNS.includes(x)));
  assert.deepEqual(PATTERNS.map((x) => READING.items.filter((y) => y === x).length), [12, 1, 1, 5, 3, 3]);
  assert.deepEqual(items.map((it) => it.n), Array.from({ length: 25 }, (_, i) => i + 1));
  assert.deepEqual(items.slice(0, 4).map((it) => [it.words, it.pattern]), [
    ['There must be another way', 'Statement'], ['trying to imitate it as closely as possible', 'Statement'],
    ['I could make the sounds', 'Nonfinal: closely connected'], ['the rhythm, the pitch, and the musicality', 'Series with and'],
  ]);
  assert.deepEqual(items.slice(-3).map((it) => [it.words, it.pattern]), [
    ['so it can be studied and learned just like words and sounds are', 'Statement'], ['Ready?', 'Yes-no question'], ['Let’s get started', 'Command'],
  ]);
  // Series have their three items; a nonfinal group is followed by more of its sentence.
  for (const it of items.filter((x) => x.pattern === 'Series with and')) assert.equal(it.words.split(',').length, 3, it.words);
  const after = (it) => plain(text).slice(plain(text).indexOf(it.words) + it.words.length);
  for (const it of items.filter((x) => x.pattern.startsWith('Nonfinal'))) {
    assert.ok(/\.\.\.$/.test(it.words) || /^[,:]\s*\S/.test(after(it)), it.words);
  }
  // Whole thought groups, not bits of words; no group graded twice.
  for (const it of items) assert.match(it.words, /^[A-Za-z’“]/, it.words);
  assert.deepEqual(repeated(items.map((it) => it.words.toLowerCase())), []);
  // The groups in bold are spread over the text: every paragraph has some, and no sentence more than four.
  assert.ok(READING.paragraphs.every((p) => bold(p).length > 0));
  for (const x of READING.paragraphs.join(' ').split(/(?<=[.?!][”’]?(?:\*\*)?)\s+/)) assert.ok(bold(x).length <= 4, x);
});

test('the teacher’s text, cut to whole sentences', () => {
  // The sentences kept, in order (nothing reworded): from the first to “Let’s get started.”
  assert.equal(sentences[0], '“There must be another way,” I told myself, discouraged.');
  assert.equal(sentences[1], 'I had spent what seemed like countless hours listening and re-listening to a German language audio track, trying to imitate it as closely as possible.');
  assert.equal(sentences[2], 'I could make the sounds, but when I tried to mimic the rhythm, the pitch, and the musicality of the German native speaker, I kept falling short.');
  assert.ok(sentences.includes('For intonation patterns...nothing.'));
  assert.equal(sentences.at(-2), 'Ready?');
  assert.equal(sentences.at(-1), 'Let’s get started.');
  assert.equal(sentences.length, 15);
  for (const x of sentences) assert.match(x, /^[“A-Z].*[.?!][”]?$/, x);
  assert.equal(READING.title, 'There must be another way');
});

test('the reading fits its two minutes, with time to spare, and is not short', () => {
  // A learner reading steadily says about 3.5 syllables a second, with a short pause between sentences.
  const syl = syllablesOf(plain(text));
  const seconds = syl / 3.5 + 0.6 * (sentences.length - 1);
  assert.ok(seconds <= RESPONSE - 10, `about ${Math.round(seconds)} s (${syl} syllables)`);
  assert.ok(seconds >= 75, `about ${Math.round(seconds)} s: more than a minute of reading`);
  assert.ok(plain(text).split(/\s+/).length >= 160, 'about 170 words');
});

test('the page never says what to listen for (the students are graded on it)', () => {
  for (const f of ['../js/format.js', '../js/app.js', '../google-apps-script/Code.gs', '../README.md']) {
    const src = readFileSync(new URL(f, import.meta.url), 'utf8');
    assert.doesNotMatch(src, /\b[1-4]\s*-\s*[1-4](\s*-\s*[1-4])*\b(?!\s*(minutes|seconds|points))/, f);
    assert.doesNotMatch(src, /\/[ɪʊæɑθðʃʒŋ]|[a-z]-[A-Z]{2,}-[a-z]/, `${f}: no sounds or stressed syllables`);
  }
  assert.deepEqual(Object.keys(READING), ['id', 'n', 'title', 'paragraphs', 'items']);
});

test('the private key: the pitch levels of every group in bold', { skip: !existsSync(KEY_FILE) && 'the key is not here' }, async () => {
  const { KEY } = await import(pathToFileURL(KEY_FILE).href);
  assert.deepEqual(Object.keys(KEY), READINGS.map((r) => r.id));
  const items = itemsOf(READING);
  const byPattern = new Map();
  assert.equal(KEY.r1.length, items.length);
  items.forEach((it, i) => {
    const entry = KEY.r1[i];
    const levels = entry.filter(isFormula);
    const notes = entry.filter((x) => !isFormula(x));
    // Its pitch levels, the same for the same pattern, and one note.
    assert.ok(levels.length >= 1 && levels.length <= 2, `${it.n}: ${entry}`);
    const seen = byPattern.get(it.pattern);
    if (seen) assert.deepEqual(levels, seen, `${it.pattern}: ${it.words}`);
    else byPattern.set(it.pattern, levels);
    assert.equal(notes.length, 1, `${it.n}: one note`);
    // A note that quotes words quotes words of the text.
    for (const [, q] of notes[0].matchAll(/“([^”]+)”/g)) {
      assert.ok(plain(text).toLowerCase().includes(q.toLowerCase()), `${it.n}: “${q}” is not in the text`);
    }
    // A series has three thought groups.
    if (/, and /.test(it.words)) assert.ok(levels.every((f) => f.split('/').length === 3), it.words);
  });
});

test('after a reload: back to the reading if it was interrupted', () => {
  const steps = buildTimeline();
  assert.equal(resumeIndex(steps, []), 0);
  assert.equal(resumeIndex(steps, ['r1']), steps.length);
});

test('the quick demo shortens every clock but keeps at least 3 seconds', () => {
  assert.deepEqual(buildTimeline({ scale: 0.1 }).filter((s) => s.seconds).map((s) => s.seconds), [6, 12]);
  assert.ok(buildTimeline({ scale: 0.001 }).filter((s) => s.seconds).every((s) => s.seconds === 3));
});

test('helpers: plain text, words in bold, capitals', () => {
  const s = 'I **didn’t** want to, **did I**?';
  assert.equal(plain(s), 'I didn’t want to, did I?');
  assert.deepEqual(bold(s), ['didn’t', 'did I']);
  assert.equal(caps(s), 'I DIDN’T want to, DID I?');
});

test('the clock shows mm:ss and rounds up', () => {
  assert.equal(fmt(120), '02:00');
  assert.equal(fmt(59.2), '01:00');
  assert.equal(fmt(-1), '00:00');
});

test('the exam keeps its own storage: the practice is on the same site', () => {
  const src = (f) => readFileSync(new URL(f, import.meta.url), 'utf8');
  assert.match(src('../js/api.js'), /const KEY = 'intex\.script';/);
  assert.match(src('../js/store.js'), /const DB = 'intonation-exam';/);
  assert.match(src('../js/app.js'), /const SESSION = 'intex\.session';/);
  assert.match(src('../js/app.js'), /const UNLOCK = 'intex\.teacher';/);
  assert.doesNotMatch(src('../js/app.js') + src('../js/api.js') + src('../js/store.js'), /'into\.|'intonation-practice'/);
});
