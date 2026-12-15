// The intonation exam: one page, read aloud.
//
//   The reading   the teacher's text, cut to whole sentences (in order, nothing
//                 reworded): about 85 seconds of reading. The student prepares
//                 (one minute), then the microphone records the reading (two
//                 minutes). The clock runs every step by itself.
//
// The words in **bold** are what is graded: five for each of intonation,
// connected speech, stress, vowels and consonants (ITEMS says which is which,
// in the order they appear). A point for each one said well: 25 points.
//
// What the teacher listens for in each one (the pitch levels of the intonation,
// the sound, the syllable that takes the stress) is not here: this page and its
// repository are public. It is only in the teacher's Apps Script (the headers
// of the «Reading» tab and the «Items» tab), made from a private file that is
// not in the repository.

// The clock. On (true): the clocks below run every step by themselves. Off
// (false): nothing is timed; the students start and stop the recording.
export const CLOCK = true;

export const PREP = 60;
export const RESPONSE = 120;

// Without the clock, a recording the student forgets to stop ends by itself
// after this long.
export const MAX_RECORDING = 480;

// What the exam is worth in the course grade (the teacher's sheet shows it).
export const WEIGHT = 5;

// How a length of time is said: 60 → "one minute", 50 → "50 seconds", 120 → "two minutes".
const NUMBERS = ['', 'one', 'two', 'three', 'four', 'five'];
export const duration = (s) => (s % 60 ? `${s} seconds` : s === 60 ? 'one minute' : `${NUMBERS[s / 60] || s / 60} minutes`);

// What is graded, five words or phrases of each.
export const CATEGORIES = ['Intonation', 'Connected speech', 'Stress', 'Vowels', 'Consonants'];
export const PER_CATEGORY = 5;

export const READINGS = [
  {
    id: 'r1',
    n: 1,
    title: 'There must be another way',
    // The teacher's text, whole sentences in order: from the start to “I kept falling short.”
    // (without the audio track's last sentences, about reading alone and sounding like an
    // impostor), from “I didn’t want to do impressions” to “a pencil” (without “In my mind”),
    // the lines about words, sounds and intonation patterns, “That’s why I’ve developed a
    // system…” and the end.
    paragraphs: [
      '“**There must be another way**,” I **told** myself, **discouraged**.',
      'I had spent what seemed like countless hours **listening and** re-listening to a German language audio **track**, trying to **imitate** it as closely as possible.',
      'I could make the sounds, but when I tried to **mimic** the **rhythm**, the pitch, and the **musicality** of the German native speaker, I **kept falling** short.',
      'I didn’t **want to** do impressions, and **copy** someone else’s **voice**. I wanted to **speak**, understand, and be understood, just like any natural-born **German** would. So I **practiced** hard, and did **lots of** research. One day, I finally **figured it out**.',
      'The solution was simple. I only needed **three things**: **the audio, the printed text, and a pencil**.',
      '**To learn words**, we have written language and dictionaries. To learn sounds, we have romanization and the **International** Phonetic Alphabet (IPA). **For intonation patterns...nothing.**',
      'That’s why I’ve developed a system to make intonation **accessible** to language learners, so it can be studied and learned just like words and sounds are.',
      '**Ready?** Let’s get started.',
    ],
    // What each word in bold is graded on, in order.
    items: [
      'Intonation', // There must be another way
      'Vowels', // told
      'Stress', // discouraged
      'Connected speech', // listening and
      'Vowels', // track
      'Stress', // imitate
      'Vowels', // mimic
      'Consonants', // rhythm
      'Stress', // musicality
      'Connected speech', // kept falling
      'Connected speech', // want to
      'Vowels', // copy
      'Consonants', // voice
      'Vowels', // speak
      'Consonants', // German
      'Consonants', // practiced
      'Connected speech', // lots of
      'Connected speech', // figured it out
      'Consonants', // three things
      'Intonation', // the audio, the printed text, and a pencil
      'Intonation', // To learn words
      'Stress', // International
      'Intonation', // For intonation patterns...nothing.
      'Stress', // accessible
      'Intonation', // Ready?
    ],
  },
];

// "**word**" → the plain text (what the teacher's sheet keeps), and the words in bold.
export const plain = (s) => s.replace(/\*\*/g, '');
export const bold = (s) => [...s.matchAll(/\*\*(.+?)\*\*/g)].map((m) => m[1]);
// The text with the words in bold in CAPITALS (the teacher's sheet).
export const caps = (s) => s.replace(/\*\*(.+?)\*\*/g, (m, w) => w.toUpperCase());

// What is graded in a reading: each word or phrase in bold, its number and what it is graded on.
export const itemsOf = (r) => bold(r.paragraphs.join(' ')).map((words, i) => ({ n: i + 1, words, category: r.items[i] }));

// Points: a point for each word or phrase in bold said well.
export const READING_POINTS = READINGS.map((r) => r.items.length);
export const TOTAL_POINTS = READING_POINTS.reduce((a, b) => a + b, 0);

const list = (words) => `${words.slice(0, -1).join(', ')} and ${words.at(-1)}`;
const graded = () => list(CATEGORIES.map((c) => c.toLowerCase()));

// The directions say the clocks when the clock is on, and the buttons when it is off.
export const intro = (clock = CLOCK) =>
  'This is the intonation exam. You will read aloud one text. ' +
  `The words in bold are graded: ${graded()}. ` +
  (clock
    ? `You will have ${duration(PREP)} to prepare and ${duration(RESPONSE)} to read the text aloud. ` +
      'The exam runs by itself. Your microphone turns on when it is time to read and turns off when the time is up. You cannot pause or go back.'
    : 'Take the time you need to prepare. When you are ready, press Start recording and read the text aloud; ' +
      'when you finish, press Stop recording.');
export const INTRO = intro();

export const directions = (_reading, clock = CLOCK) =>
  'In this part, you will read aloud the text on the screen. Read it as naturally as you can, and take care with the words in bold: they are graded. ' +
  (clock
    ? `You will have ${duration(PREP)} to prepare. Then you will have ${duration(RESPONSE)} to read the text aloud.`
    : 'Take the time you need to prepare. When you are ready, press Start recording and read the text aloud. When you finish, press Stop recording.');

// The recorded answers, in order.
export const RESPONSES = READINGS.map((r) => ({ id: r.id, label: READINGS.length > 1 ? `Reading ${r.n}` : 'Reading', short: String(r.n), title: r.title }));

// Every step of the exam, in order. `scale` shortens the clocks (quick tests of the page).
//   intro     – general directions, spoken
//   part      – the directions of the reading, spoken (the text is not shown yet)
//   prep      – the text appears: preparation time on the clock, or until Start recording
//   response  – the microphone records for `seconds`, or until Stop recording
// Without the clock the steps have no `seconds`.
export function buildTimeline({ scale = 1, clock = CLOCK } = {}) {
  const t = (s) => (clock ? { seconds: Math.max(3, Math.round(s * scale)) } : {});
  const steps = [{ type: 'intro', say: intro(clock) }];
  for (const r of READINGS) {
    steps.push({ type: 'part', reading: r.id, say: `${RESPONSES.find((x) => x.id === r.id).label}. ${directions(r, clock)}` });
    steps.push({ type: 'prep', reading: r.id, ...t(PREP), say: 'Begin preparing now.' });
    steps.push({
      type: 'response',
      reading: r.id,
      id: r.id,
      ...t(RESPONSE),
      // Without the clock the student starts the recording: the beep is the cue.
      say: clock ? 'Begin reading aloud now.' : '',
      prompt: r.paragraphs.map(caps).join(' '),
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
export const aboutMinutes = (steps = buildTimeline({ clock: true })) => Math.round(timedSeconds(steps) / 60) + 1;

// After a reload: start again from the reading that was interrupted.
export function resumeIndex(steps, done) {
  let last = -1;
  steps.forEach((s, i) => s.type === 'response' && done.includes(s.id) && (last = i));
  return last + 1;
}
