// The intonation exam: three readings aloud.
//
//   Readings 1, 2 and 3   15 separate sentences each, every one with the name of
//                         its intonation pattern. The student prepares (50
//                         seconds), then the microphone records the reading
//                         (50 seconds). The clock runs every step by itself.
//
// The patterns are the 14 of the inventory in Lessons 6 and 7 of the Manual of
// American English Pronunciation ("Inventory of Intonation Patterns Having
// Grammatical Meanings"). Every reading has all 14, plus one more: another
// kind of nonfinal intonation (Readings 1 and 3) or two patterns in one
// sentence (Reading 2). The sentences are short, so fifteen of them fit in 50
// seconds.
//
// The words in **bold** carry the pattern when it is only part of the
// sentence (the tag, the name, the first thought group, the word in focus);
// without bold, the pattern is the whole sentence.
//
// The pitch numbers of the patterns are not here: this page and its repository
// are public. They are only in the teacher's Apps Script (the headers of each
// reading's tab and the «Patterns» tab), made from a private file that is not
// in the repository.

// The clock. On (true): the clocks below run every step by themselves. Off
// (false): nothing is timed; the students start and stop each recording.
export const CLOCK = true;

export const PREP = 50;
export const RESPONSE = 50;

// Without the clock, a recording the student forgets to stop ends by itself
// after this long.
export const MAX_RECORDING = 300;

// What the exam is worth in the course grade (the teacher's sheet shows it).
export const WEIGHT = 5;

// How a length of time is said: 60 → "one minute", 50 → "50 seconds", 300 → "5 minutes".
export const duration = (s) => (s % 60 ? `${s} seconds` : s === 60 ? 'one minute' : `${s / 60} minutes`);

// The 14 patterns of the manual's inventory, and the names the sentences use for them.
export const PATTERNS = [
  [1, 'Statements, requests, commands, wh-questions'],
  [2, 'Yes-no questions'],
  [3, 'Echo questions'],
  [4, 'Contrasts, comparisons'],
  [5, 'Implicit contrasts'],
  [6, 'Nonfinal intonation (distantly connected, closely connected, suspense)'],
  [7, 'Series with and'],
  [8, 'Alternatives with or'],
  [9, 'Alternative questions requiring a choice'],
  [10, 'Double yes-no questions'],
  [11, 'Direct address'],
  [12, 'Tag questions (real questions)'],
  [13, 'Tag questions (agreement expected)'],
  [14, 'Focus'],
];

export const LABELS = {
  Statement: [1],
  'Wh-question': [1],
  Command: [1],
  Request: [1],
  'Yes-no question': [2],
  'Yes-no question (statement word order)': [2],
  'Echo question': [3],
  Contrast: [4],
  Comparison: [4],
  'Implicit contrast': [5],
  'Nonfinal: distantly connected': [6],
  'Nonfinal: closely connected': [6],
  'Nonfinal: suspense': [6],
  'Series with and': [7],
  'Alternatives with or': [8],
  'Alternative question requiring a choice': [9],
  'Double yes-no question': [10],
  'Direct address': [11],
  'Tag question (real question)': [12],
  'Tag question (agreement expected)': [13],
  Focus: [14],
  'Command + direct address': [1, 11],
};

export const READINGS = [
  {
    id: 'r1',
    n: 1,
    title: 'Intonation patterns',
    sentences: [
      { text: 'My sister works at a bank.', label: 'Statement' },
      { text: 'Did you call the doctor?', label: 'Yes-no question' },
      { text: 'They’re getting married when?', label: 'Echo question' },
      { text: 'My car is older than yours.', label: 'Comparison' },
      { text: '**We** didn’t break the window.', label: 'Implicit contrast' },
      { text: '**The bus was full**; I walked home.', label: 'Nonfinal: distantly connected' },
      { text: 'She likes cats, dogs, and birds.', label: 'Series with and' },
      { text: 'You can walk, run, or swim.', label: 'Alternatives with or' },
      { text: 'Do you want rice, or beans?', label: 'Alternative question requiring a choice' },
      { text: 'Do you have brothers, or sisters?', label: 'Double yes-no question' },
      { text: '**Laura**, the taxi is waiting.', label: 'Direct address' },
      { text: 'You don’t eat meat, **do you**?', label: 'Tag question (real question)' },
      { text: 'You’re tired, **aren’t you**?', label: 'Tag question (agreement expected)' },
      { text: 'Did **they** cancel the class?', label: 'Focus' },
      { text: '**As soon as I sat down**, the phone rang.', label: 'Nonfinal: suspense' },
    ],
  },
  {
    id: 'r2',
    n: 2,
    title: 'Intonation patterns',
    sentences: [
      { text: 'Where did you park the car?', label: 'Wh-question' },
      { text: 'You sold your bike?', label: 'Yes-no question (statement word order)' },
      { text: 'You paid how much?', label: 'Echo question' },
      { text: 'I asked for water, not juice.', label: 'Contrast' },
      { text: '**Tuesday** is better for me.', label: 'Implicit contrast' },
      { text: '**Before you leave**, turn off the lights.', label: 'Nonfinal: closely connected' },
      { text: 'I visited Rome, Paris, and London.', label: 'Series with and' },
      { text: 'Bring a sandwich, a salad, or some fruit.', label: 'Alternatives with or' },
      { text: 'Is your dog a boy, or a girl?', label: 'Alternative question requiring a choice' },
      { text: 'Can you ski, or skate?', label: 'Double yes-no question' },
      { text: '**Daniel**, your coffee is cold.', label: 'Direct address' },
      { text: 'The game starts at eight, **doesn’t it**?', label: 'Tag question (real question)' },
      { text: 'You love chocolate, **don’t you**?', label: 'Tag question (agreement expected)' },
      { text: 'Are you taking the **early** flight?', label: 'Focus' },
      { text: 'Sit down, **Peter**.', label: 'Command + direct address' },
    ],
  },
  {
    id: 'r3',
    n: 3,
    title: 'Intonation patterns',
    sentences: [
      { text: 'Please wait outside.', label: 'Request' },
      { text: 'Are you ready for the trip?', label: 'Yes-no question' },
      { text: 'She bought a what?', label: 'Echo question' },
      { text: 'Trains are faster than buses.', label: 'Comparison' },
      { text: '**She** paid for dinner.', label: 'Implicit contrast' },
      { text: '**When I looked up**, he was gone.', label: 'Nonfinal: suspense' },
      { text: 'We need plates, cups, and napkins.', label: 'Series with and' },
      { text: 'Wear a hat, a scarf, or gloves.', label: 'Alternatives with or' },
      { text: 'Is your car black, or white?', label: 'Alternative question requiring a choice' },
      { text: 'Would you like some milk, or sugar?', label: 'Double yes-no question' },
      { text: '**Andrea**, the phone is for you.', label: 'Direct address' },
      { text: 'You haven’t seen my glasses, **have you**?', label: 'Tag question (real question)' },
      { text: 'The kids were great, **weren’t they**?', label: 'Tag question (agreement expected)' },
      { text: 'Did you lose **another** umbrella?', label: 'Focus' },
      { text: '**If it rains tomorrow**, we’ll stay home.', label: 'Nonfinal: closely connected' },
    ],
  },
];

// "**word**" → the plain text (what the teacher's sheet keeps), and the words in bold.
export const plain = (s) => s.replace(/\*\*/g, '');
export const bold = (s) => [...s.matchAll(/\*\*(.+?)\*\*/g)].map((m) => m[1]);
// The sentence with the words in bold in CAPITALS (the teacher's sheet).
export const caps = (s) => s.replace(/\*\*(.+?)\*\*/g, (m, w) => w.toUpperCase());

// Points: a point for each sentence read with the right intonation.
export const READING_POINTS = READINGS.map((r) => r.sentences.length);
export const TOTAL_POINTS = READING_POINTS.reduce((a, b) => a + b, 0);

const COUNT = ['no', 'one', 'two', 'three', 'four'];

// The directions say the clocks when the clock is on, and the buttons when it is off.
export const intro = (clock = CLOCK) =>
  `This is the intonation exam. It has ${COUNT[READINGS.length]} parts. In each part, you will read aloud fifteen sentences; ` +
  'next to each sentence you will see the name of its intonation pattern. ' +
  (clock
    ? `For each reading you will have ${duration(PREP)} to prepare and ${duration(RESPONSE)} to read the sentences aloud. ` +
      'The exam runs by itself. Your microphone turns on when it is time to read and turns off when the time is up. You cannot pause or go back.'
    : 'For each reading, take the time you need to prepare. When you are ready, press Start recording and read the sentences aloud; ' +
      'when you finish, press Stop recording. You cannot go back to a part you have finished.');
export const INTRO = intro();

export const directions = (_reading, clock = CLOCK) =>
  'In this part, you will read aloud the sentences on the screen. Say each sentence with the intonation pattern written next to it. ' +
  'When part of a sentence is in bold, those words carry the pattern. ' +
  (clock
    ? `You will have ${duration(PREP)} to prepare. Then you will have ${duration(RESPONSE)} to read the sentences aloud.`
    : 'Take the time you need to prepare. When you are ready, press Start recording and read the sentences aloud. When you finish, press Stop recording.');

// The recorded answers, in order.
export const RESPONSES = READINGS.map((r) => ({ id: r.id, label: `Reading ${r.n}`, short: String(r.n), title: r.title }));

// Every step of the exam, in order. `scale` shortens the clocks (quick tests of the page).
//   intro     – general directions, spoken
//   part      – the directions of a reading, spoken (the sentences are not shown yet)
//   prep      – the sentences appear: preparation time on the clock, or until Start recording
//   response  – the microphone records for `seconds`, or until Stop recording
// Without the clock the steps have no `seconds`.
export function buildTimeline({ scale = 1, clock = CLOCK } = {}) {
  const t = (s) => (clock ? { seconds: Math.max(3, Math.round(s * scale)) } : {});
  const steps = [{ type: 'intro', say: intro(clock) }];
  for (const r of READINGS) {
    steps.push({ type: 'part', reading: r.id, say: `Reading ${r.n}. ${directions(r, clock)}` });
    steps.push({ type: 'prep', reading: r.id, ...t(PREP), say: 'Begin preparing now.' });
    steps.push({
      type: 'response',
      reading: r.id,
      id: r.id,
      ...t(RESPONSE),
      // Without the clock the student starts the recording: the beep is the cue.
      say: clock ? 'Begin reading aloud now.' : '',
      prompt: r.sentences.map((s, i) => `${i + 1}. ${caps(s.text)} (${s.label})`).join(' '),
    });
  }
  return steps;
}

// How long the exam takes, in seconds, not counting the spoken directions.
export function timedSeconds(steps) {
  return steps.reduce((n, s) => n + (s.seconds || 0), 0);
}

// About how many minutes the whole exam takes, directions included (with the
// clock off, about what its clocks would give).
export const aboutMinutes = (steps = buildTimeline({ clock: true })) => Math.round(timedSeconds(steps) / 60) + 3;

// After a reload: start again from the reading that was interrupted.
export function resumeIndex(steps, done) {
  let last = -1;
  steps.forEach((s, i) => s.type === 'response' && done.includes(s.id) && (last = i));
  return last + 1;
}
