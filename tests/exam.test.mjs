import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import {
  READINGS, PATTERNS, LABELS, RESPONSES, CLOCK, PREP, RESPONSE, MAX_RECORDING, READING_POINTS, TOTAL_POINTS, WEIGHT,
  INTRO, intro, directions, duration, buildTimeline, timedSeconds, aboutMinutes, resumeIndex, plain, bold, caps,
} from '../js/format.js';
import { fmt } from '../js/clock.js';
import { KEY_FILE, isFormula } from '../scripts/exam-gs.mjs';
import { syllablesOf } from './syllables.mjs';

const repeated = (list) => list.filter((x, i) => list.indexOf(x) !== i);
const all = READINGS.flatMap((r) => r.sentences);
// The patterns whose words in bold carry them (the rest are the whole sentence).
const PARTIAL = ['Implicit contrast', 'Nonfinal: distantly connected', 'Nonfinal: closely connected', 'Nonfinal: suspense',
  'Direct address', 'Tag question (real question)', 'Tag question (agreement expected)', 'Focus', 'Command + direct address'];

test('three readings of 15 sentences: 50 seconds to prepare and 50 to read each, with the clock', () => {
  assert.equal(CLOCK, true);
  assert.equal(PREP, 50);
  assert.equal(RESPONSE, 50);
  const steps = buildTimeline();
  assert.deepEqual(steps.map((s) => `${s.type}:${s.reading || ''}:${s.seconds || ''}`), [
    'intro::',
    'part:r1:', 'prep:r1:50', 'response:r1:50',
    'part:r2:', 'prep:r2:50', 'response:r2:50',
    'part:r3:', 'prep:r3:50', 'response:r3:50',
  ]);
  assert.equal(timedSeconds(steps), 300);
  assert.equal(aboutMinutes(steps), 8);
  assert.deepEqual(steps.filter((s) => s.type === 'response').map((s) => s.id), RESPONSES.map((r) => r.id));
  assert.deepEqual(RESPONSES.map((r) => r.label), ['Reading 1', 'Reading 2', 'Reading 3']);
  // A point for each sentence read with its pattern: 45 points, worth 5 % of the course.
  assert.deepEqual(READING_POINTS, [15, 15, 15]);
  assert.equal(TOTAL_POINTS, 45);
  assert.equal(WEIGHT, 5);
});

test('the directions say the same clocks, and the exam runs by itself', () => {
  assert.equal(INTRO, intro(true));
  assert.match(INTRO, /^This is the intonation exam\. It has three parts\. In each part, you will read aloud fifteen sentences;/);
  assert.match(INTRO, /For each reading you will have 50 seconds to prepare and 50 seconds to read the sentences aloud\./);
  assert.match(INTRO, /The exam runs by itself\./);
  assert.match(directions(READINGS[0]), /You will have 50 seconds to prepare\. Then you will have 50 seconds to read the sentences aloud\.$/);
  assert.deepEqual([60, 50, 300].map(duration), ['one minute', '50 seconds', '5 minutes']);
  const steps = buildTimeline();
  assert.equal(steps[0].say, INTRO);
  assert.deepEqual(steps.filter((s) => s.type === 'part').map((s) => s.say.slice(0, 10)), ['Reading 1.', 'Reading 2.', 'Reading 3.']);
  assert.ok(steps.filter((s) => s.type === 'prep').every((s) => s.say === 'Begin preparing now.'));
  assert.ok(steps.filter((s) => s.type === 'response').every((s) => s.say === 'Begin reading aloud now.'));
  // The sheet keeps the sentences, numbered, with their patterns.
  assert.match(steps[3].prompt, /^1\. My sister works at a bank\. \(Statement\) 2\. Did you call the doctor\? \(Yes-no question\) /);
  assert.match(steps[9].prompt, /15\. IF IT RAINS TOMORROW, we’ll stay home\. \(Nonfinal: closely connected\)$/);
});

test('with the clock off (the switch in format.js), nothing is timed and the directions say the buttons', () => {
  const steps = buildTimeline({ clock: false });
  assert.ok(steps.every((s) => !('seconds' in s)));
  assert.equal(timedSeconds(steps), 0);
  assert.equal(aboutMinutes(), 8);
  assert.deepEqual(steps.filter((s) => s.type === 'response').map((s) => s.say), ['', '', '']);
  assert.match(intro(false), /press Start recording and read the sentences aloud; when you finish, press Stop recording\./);
  for (const s of steps) assert.doesNotMatch(s.say, /\d+ seconds|minutes?\b|time is up|runs by itself/i, s.say);
  assert.ok(MAX_RECORDING >= 4 * RESPONSE);
});

test('every reading has the 14 patterns of the manual’s inventory, plus one more', () => {
  assert.deepEqual(PATTERNS.map(([n]) => n), Array.from({ length: 14 }, (_, i) => i + 1));
  for (const s of all) assert.ok(LABELS[s.label], `unknown pattern: ${s.label}`);
  for (const r of READINGS) {
    assert.equal(r.sentences.length, 15, r.id);
    const covered = new Set(r.sentences.flatMap((s) => LABELS[s.label]));
    assert.deepEqual([...covered].sort((a, b) => a - b), PATTERNS.map(([n]) => n), r.id);
  }
  // Readings 1 and 3: a second kind of nonfinal intonation. Reading 2: two patterns in one sentence.
  const nonfinal = (r) => r.sentences.filter((s) => s.label.startsWith('Nonfinal')).map((s) => s.label);
  assert.equal(nonfinal(READINGS[0]).length, 2);
  assert.equal(nonfinal(READINGS[2]).length, 2);
  assert.deepEqual(repeated(nonfinal(READINGS[0])), []);
  assert.deepEqual(repeated(nonfinal(READINGS[2])), []);
  assert.equal(READINGS[1].sentences.filter((s) => LABELS[s.label].length === 2).length, 1);
  // Between them, all three kinds of nonfinal intonation and both kinds of tag question.
  const labels = all.map((s) => s.label);
  for (const l of ['Nonfinal: distantly connected', 'Nonfinal: closely connected', 'Nonfinal: suspense']) assert.ok(labels.includes(l), l);
});

test('separate sentences; bold only where the pattern is part of the sentence', () => {
  for (const s of all) {
    assert.equal(s.text.split('**').length % 2, 1, `unbalanced ** in: ${s.text}`);
    assert.match(plain(s.text), /^[A-Z].*[.?!]$/, `one whole sentence: ${s.text}`);
    assert.doesNotMatch(plain(s.text), /[.?!]\s/, `one sentence per line: ${s.text}`);
    assert.equal(bold(s.text).length > 0, PARTIAL.includes(s.label), `${s.label}: ${s.text}`);
  }
  // Questions end in a question mark, the rest don't (a name in direct address can come with either).
  for (const s of all.filter((x) => x.label !== 'Direct address')) {
    const question = /question/i.test(s.label) || s.label === 'Focus';
    assert.equal(plain(s.text).endsWith('?'), question, s.text);
  }
  // Series and alternatives have three items; questions with "or" have two.
  for (const s of all.filter((x) => /Series|Alternatives with/.test(x.label))) assert.equal(plain(s.text).split(',').length, 3, s.text);
  for (const s of all.filter((x) => /choice|Double/.test(x.label))) assert.match(plain(s.text), /, or /, s.text);
  // A focus is not on the last word: there the rise falls anyway.
  for (const s of all.filter((x) => x.label === 'Focus')) assert.doesNotMatch(s.text, /\*\*\?$/, s.text);
});

test('no sentence twice, none from the practice, and none from the manual or the assignment', () => {
  const lower = all.map((s) => plain(s.text).toLowerCase());
  assert.deepEqual(repeated(lower), []);
  // The sentences of the Intonation Practice: the exam has new ones.
  const practice = [
    'The train leaves at noon.', 'Did you finish the report?', 'She moved to which city?', 'My brother is taller than my father.',
    'I never said that.', 'Don’t wait for me; I’ll be late.', 'We bought apples, pears, and grapes.',
    'You can pay in cash, by card, or by check.', 'Would you like tea, or coffee?', 'Have you been to Mexico, or Peru?',
    'Professor, may I come in?', 'The meeting isn’t today, is it?', 'That movie was great, wasn’t it?', 'Did you take my keys?',
    'When I opened the door, the room was empty.', 'Why is the store closed today?', 'You’re leaving already?',
    'You left your phone where?', 'She studies at night, not in the morning.', 'This one is broken.',
    'If you need help, just call me.', 'She speaks English, French, and German.', 'We can meet on Monday, Tuesday, or Friday.',
    'Is your class at ten, or at eleven?', 'Do you need a pen, or some paper?', 'Doctor Smith, your patient is here.',
    'You didn’t lock the door, did you?', 'It’s cold this morning, isn’t it?', 'Are you driving to work tomorrow?',
    'Close the window, Anna.', 'What time does the class start?', 'Is the museum open on Sundays?', 'You saw who at the party?',
    'Summer here is hotter than winter.', 'When the rain stops, we’ll go outside.', 'I need eggs, milk, and butter.',
    'Do you want the red one, or the blue one?', 'Would you like some soup, or a salad?', 'Kevin, can you hear me?',
    'This exercise is easy, isn’t it?',
  ].map((s) => s.toLowerCase());
  for (const s of lower) assert.ok(!practice.includes(s), `“${s}” is in the practice`);
  const text = lower.join(' | ');
  for (const taken of [
    "it's raining", 'let’s go', 'what time is it', 'did she answer', 'his arabic', 'like her mother', "wouldn't do that", 'wouldn’t do that',
    'can you believe that', 'let’s not go', 'if you say so', 'you know what', 'we read plays', 'come at eleven', 'speak first',
    'say nothing', 'sell chicken', 'can you help me', 'isn’t jones', 'nice day', 'buy the house', 'getting hotter',
    'what’s your name', 'i’m ann', 'where do you live', 'beautiful place', 'drive to the office',
  ]) {
    assert.ok(!text.includes(taken), `“${taken}” is in the manual or the assignment`);
  }
});

test('each reading fits its 50 seconds, with time to spare', () => {
  // A learner reading steadily says about 3.5 syllables a second, with a short pause between sentences.
  for (const r of READINGS) {
    const syl = r.sentences.reduce((n, s) => n + syllablesOf(plain(s.text)), 0);
    const seconds = syl / 3.5 + 0.6 * (r.sentences.length - 1);
    assert.ok(seconds <= RESPONSE - 10, `${r.id}: about ${Math.round(seconds)} s (${syl} syllables)`);
    assert.ok(syl >= 80, `${r.id}: ${syl} syllables`);
  }
});

test('the page never says the pitch levels (the students are graded on them)', () => {
  for (const f of ['../js/format.js', '../js/app.js', '../google-apps-script/Code.gs', '../README.md']) {
    const src = readFileSync(new URL(f, import.meta.url), 'utf8');
    assert.doesNotMatch(src, /\b[1-4]\s*-\s*[1-4](\s*-\s*[1-4])*\b(?!\s*(minutes|seconds|points))/, f);
  }
  for (const s of all) assert.deepEqual(Object.keys(s), ['text', 'label'], s.text);
});

test('the private key: pitch levels for every sentence, the same for the same pattern', { skip: !existsSync(KEY_FILE) && 'the key is not here' }, async () => {
  const { KEY } = await import(pathToFileURL(KEY_FILE).href);
  assert.deepEqual(Object.keys(KEY), READINGS.map((r) => r.id));
  const byLabel = new Map();
  READINGS.forEach((r) => {
    assert.equal(KEY[r.id].length, r.sentences.length, r.id);
    r.sentences.forEach((s, i) => {
      const entry = KEY[r.id][i];
      const levels = entry.filter(isFormula);
      assert.ok(levels.length >= 1 && levels.length <= 2, `${r.id} ${i + 1}: ${entry}`);
      assert.ok(entry.filter((x) => !isFormula(x)).length <= 1, `${r.id} ${i + 1}: one note at most`);
      // The same pattern has the same pitch levels in every reading.
      const seen = byLabel.get(s.label);
      if (seen) assert.deepEqual(levels, seen, `${s.label}: ${s.text}`);
      else byLabel.set(s.label, levels);
      // A note that quotes words quotes words of its sentence.
      for (const [, q] of (entry.find((x) => !isFormula(x)) || '').matchAll(/“([^”]+)”/g)) {
        assert.ok(plain(s.text).toLowerCase().includes(q.toLowerCase()), `${r.id} ${i + 1}: “${q}” is not in “${plain(s.text)}”`);
      }
      // Thought groups: series and alternatives have three, questions with "or" two.
      const groups = (f) => f.split('/').length;
      if (/Series|Alternatives with/.test(s.label)) assert.ok(levels.every((f) => groups(f) === 3), s.text);
      if (/choice|Double/.test(s.label)) assert.ok(levels.every((f) => groups(f) === 2), s.text);
    });
  });
});

test('after a reload: back to the interrupted reading', () => {
  const steps = buildTimeline();
  const at = (pred) => steps.findIndex(pred);
  assert.equal(resumeIndex(steps, []), 0);
  assert.equal(resumeIndex(steps, ['r1']), at((s) => s.type === 'part' && s.reading === 'r2'));
  assert.equal(resumeIndex(steps, ['r1', 'r2']), at((s) => s.type === 'part' && s.reading === 'r3'));
  assert.equal(resumeIndex(steps, ['r1', 'r2', 'r3']), steps.length);
});

test('the quick demo shortens every clock but keeps at least 3 seconds', () => {
  assert.deepEqual(buildTimeline({ scale: 0.1 }).filter((s) => s.seconds).map((s) => s.seconds), [5, 5, 5, 5, 5, 5]);
  assert.ok(buildTimeline({ scale: 0.001 }).filter((s) => s.seconds).every((s) => s.seconds === 3));
});

test('helpers: plain text, words in bold, capitals', () => {
  const s = 'You don’t eat meat, **do you**?';
  assert.equal(plain(s), 'You don’t eat meat, do you?');
  assert.deepEqual(bold(s), ['do you']);
  assert.equal(caps(s), 'You don’t eat meat, DO YOU?');
});

test('the clock shows mm:ss and rounds up', () => {
  assert.equal(fmt(50), '00:50');
  assert.equal(fmt(49.2), '00:50');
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
