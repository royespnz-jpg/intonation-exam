import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import vm from 'node:vm';
import { splitCode, stripMarkers, MAX_LINES } from '../scripts/split-gs.mjs';
import { metaRows, itemRows } from '../scripts/exam-gs.mjs';
import { READINGS, RESPONSES, TOTAL_POINTS, WEIGHT, CATEGORIES } from '../js/format.js';
import { SCRIPT_VERSION, SCRIPT_APP } from '../js/config.js';

const DIR = new URL('../google-apps-script/', import.meta.url);
const code = readFileSync(new URL('Code.gs', DIR), 'utf8');
const PRIVATE = new URL('private/Code.gs', DIR);
const ROOT = 'Intonation Exam — Recordings';

// A small stand-in for the Google services the script uses.
function makeEnv(src = code) {
  const sheets = new Map();
  const makeSheet = (name) => {
    const data = [];
    const formulas = new Map();
    const boxes = new Set();
    const sheet = {
      name,
      getName: () => sheet.name,
      setName: (n) => {
        sheets.delete(sheet.name);
        sheet.name = n;
        sheets.set(n, sheet);
        return sheet;
      },
      data,
      formulas,
      boxes,
      frozen: { rows: 0, cols: 0 },
      getLastRow: () => data.length,
      getLastColumn: () => Math.max(0, ...data.map((r) => r.length)),
      appendRow: (row) => data.push([...row]),
      setFrozenRows: (n) => (sheet.frozen.rows = n),
      setFrozenColumns: (n) => (sheet.frozen.cols = n),
      setColumnWidth: () => {},
      setColumnWidths: () => {},
      getRange: (r, c, nr = 1, nc = 1) => {
        const range = {
          setValues: (vals) => {
            vals.forEach((row, i) => row.forEach((v, j) => ((data[r - 1 + i] ??= [])[c - 1 + j] = v)));
            return range;
          },
          setValue: (v) => ((data[r - 1] ??= [])[c - 1] = v),
          getValue: () => data[r - 1]?.[c - 1] ?? '',
          setFormula: (f) => formulas.set(`${r},${c}`, f),
          setFormulas: (fs) => fs.forEach((row, i) => row.forEach((f, j) => formulas.set(`${r + i},${c + j}`, f))),
          getFormula: () => formulas.get(`${r},${c}`) ?? '',
          insertCheckboxes: () => {
            for (let i = 0; i < nr; i++) for (let j = 0; j < nc; j++) boxes.add(`${r + i},${c + j}`);
            return range;
          },
          clearContent: () => data.splice(r - 1, nr),
          getValues: () => Array.from({ length: nr }, (_, i) => Array.from({ length: nc }, (_, j) => data[r - 1 + i]?.[c - 1 + j] ?? '')),
          setFontWeight: () => range,
          setWrap: () => range,
          setVerticalAlignment: () => range,
        };
        return range;
      },
    };
    return sheet;
  };
  const folders = new Map();
  const files = [];
  const props = new Map();
  const makeFolder = (path) => {
    if (folders.has(path)) return folders.get(path);
    const f = {
      path,
      getId: () => `folder:${path}`,
      isTrashed: () => false,
      getUrl: () => `https://drive/${encodeURIComponent(path)}`,
      getFoldersByName: (name) => iter(folders.has(`${path}/${name}`) ? [folders.get(`${path}/${name}`)] : []),
      createFolder: (name) => makeFolder(`${path}/${name}`),
      createFile: (blob) => {
        const n = files.length;
        const file = { blob, folder: path, getUrl: () => `https://drive/file/${n}`, getId: () => `id${n}`, setDescription: (d) => (file.description = d) };
        files.push(file);
        return file;
      },
    };
    folders.set(path, f);
    return f;
  };
  const iter = (items) => {
    let i = 0;
    return { hasNext: () => i < items.length, next: () => items[i++] };
  };
  const ctx = {
    console,
    Logger: { log: () => {} },
    SpreadsheetApp: {
      getActiveSpreadsheet: () => ({
        getName: () => 'Intonation Exam 2026',
        getSheetByName: (n) => sheets.get(n) || null,
        insertSheet: (n) => {
          const s = makeSheet(n);
          sheets.set(n, s);
          return s;
        },
      }),
    },
    DriveApp: {
      getFoldersByName: (name) => iter(folders.has(name) ? [folders.get(name)] : []),
      createFolder: (name) => makeFolder(name),
      getFolderById: (id) => {
        const f = [...folders.values()].find((x) => x.getId() === id);
        if (!f) throw new Error('not found');
        return f;
      },
    },
    PropertiesService: { getScriptProperties: () => ({ getProperty: (k) => props.get(k) ?? null, setProperty: (k, v) => props.set(k, v) }) },
    Utilities: { base64Decode: (s) => [...Buffer.from(s, 'base64')], newBlob: (bytes, type, name) => ({ bytes, type, name }) },
    LockService: { getScriptLock: () => ({ waitLock: () => {}, releaseLock: () => {} }) },
    ContentService: { MimeType: { JSON: 'json' }, createTextOutput: (body) => ({ body, setMimeType() { return this; } }) },
  };
  vm.createContext(ctx);
  vm.runInContext(src, ctx);
  const post = (payload) => JSON.parse(ctx.doPost({ postData: { contents: JSON.stringify(payload) } }).body);
  return { ctx, post, sheets, files, folders };
}

const plainJSON = (x) => JSON.parse(JSON.stringify(x));
const who = { attempt: 'mh1abc-x7y8z9', student: 'Ana Pérez', group: '3B' };
const audio = Buffer.from('fake webm').toString('base64');
const TABS = ['Exams', 'Reading', 'Items', 'Rubric'];
const EXAM_HEADERS = ['Started', 'Student', 'Group', 'Status', 'Score (of 25)', 'Percentage (of 5 %)', 'Finished',
  'Left the page', 'Restarts', 'Folder', 'Attempt'];
// The sheet of the exam with three readings, before this one.
const OLD_EXAM_HEADERS = ['Started', 'Student', 'Group', 'Status', 'Reading 1', 'Reading 2', 'Reading 3', 'Total (of 45)',
  'Percentage (of 5 %)', 'Finished', 'Left the page', 'Restarts', 'Folder', 'Attempt'];

test('setup makes the tabs, the items, the rubric and the Drive folder', () => {
  const { ctx, sheets, folders } = makeEnv();
  assert.match(ctx.setup(), /^Listo: hojas Exams, Reading, Items y Rubric/);
  assert.match(ctx.setup(), /no tiene lo que hay que escuchar/, 'the public copy says it has nothing to listen for');
  assert.deepEqual([...sheets.keys()], TABS);
  assert.deepEqual(sheets.get('Exams').data[0], EXAM_HEADERS);
  // The reading: the student, the recording, a column for each word in bold, the score.
  const head = sheets.get('Reading').data[0];
  assert.equal(head.length, 4 + 25 + 4);
  assert.deepEqual(head.slice(0, 4), ['Student', 'Group', 'Recording', 'Seconds']);
  assert.equal(head[4], '1. There must be another way\nIntonation', 'the public copy: nothing to listen for');
  assert.equal(head[5], '2. told\nVowels');
  assert.equal(head[28], '25. Let’s get started.\nIntonation');
  assert.deepEqual(head.slice(29), ['Score (of 25)', 'Comments', 'Recorded', 'Attempt']);
  assert.deepEqual(sheets.get('Reading').frozen, { rows: 1, cols: 3 });
  const items = sheets.get('Items').data;
  assert.deepEqual(items[0], ['Item', 'Words in bold', 'Graded on', 'Pitch levels', 'What to listen for']);
  assert.equal(items.length, 1 + 25);
  assert.ok(items.slice(1).every((r) => r[3] === '' && r[4] === ''), 'the public copy has nothing to listen for');
  assert.deepEqual(items[1].slice(0, 3), [1, 'There must be another way', 'Intonation']);
  assert.deepEqual(CATEGORIES.map((c) => items.slice(1).filter((r) => r[2] === c).length), [5, 5, 5, 5, 5]);
  const rubric = sheets.get('Rubric').data;
  assert.equal(rubric.length, 4);
  assert.match(rubric[1][1], /tick the box of each word or phrase in bold said well: the Score is the number of ticks, 0 to 25\./);
  assert.match(rubric[3][1], /^25 points, 5 % of the course\. Percentage = points × 5 ÷ 25, rounded to two decimals\.$/);
  assert.ok(folders.has(ROOT));
  const info = JSON.parse(ctx.doGet().body);
  assert.deepEqual(info, { ok: true, app: 'Intonation Exam', sheet: 'Intonation Exam 2026', version: 2, key: false });
  assert.equal(info.app, SCRIPT_APP);
  assert.ok(info.version >= SCRIPT_VERSION);
  // Running setup again keeps the students' rows.
  sheets.get('Reading').data.push(['Ana']);
  ctx.setup();
  assert.equal(sheets.get('Reading').data[1][0], 'Ana');
});

test('the exam in the script is the one on the page', () => {
  const { ctx } = makeEnv();
  assert.deepEqual(plainJSON(vm.runInContext('READINGS_META', ctx)), metaRows(), 'run: npm run gs');
  assert.deepEqual(plainJSON(vm.runInContext('ITEMS', ctx)), itemRows(), 'run: npm run gs');
  assert.deepEqual(plainJSON(vm.runInContext('QUESTIONS', ctx)), RESPONSES.map((r) => r.id));
  assert.equal(vm.runInContext('TOTAL', ctx), TOTAL_POINTS);
  assert.equal(vm.runInContext('WEIGHT', ctx), WEIGHT);
  // The columns the script writes to are the ones its headers name.
  const EX = plainJSON(vm.runInContext('EX', ctx));
  const RD = plainJSON(vm.runInContext('RD', ctx));
  const exams = vm.runInContext('SHEETS.exams.headers', ctx);
  assert.deepEqual([...exams], EXAM_HEADERS);
  assert.deepEqual([EX.status, EX.score, EX.pct, EX.finished, EX.left, EX.restarts, EX.folder, EX.attempt].map((c) => exams[c - 1]),
    ['Status', 'Score (of 25)', 'Percentage (of 5 %)', 'Finished', 'Left the page', 'Restarts', 'Folder', 'Attempt']);
  const head = ctx.readingHeaders_();
  assert.deepEqual([RD.recording, RD.seconds, RD.score, RD.comments, RD.recorded, RD.attempt].map((c) => head[c - 1]),
    ['Recording', 'Seconds', 'Score (of 25)', 'Comments', 'Recorded', 'Attempt']);
  assert.equal(RD.score - RD.first, READINGS[0].items.length, 'a column for each word in bold');
  assert.deepEqual([1, 5, 26, 27, 29, 30, 33].map((n) => ctx.col_(n)), ['A', 'E', 'Z', 'AA', 'AC', 'AD', 'AG']);
});

test('an exam: start, the reading in the student’s folder, a box for each word in bold, finish', () => {
  const { ctx, post, sheets, files } = makeEnv();
  ctx.setup();
  assert.equal(post({ type: 'start', ...who, startedAt: '2026-12-16T15:00:00Z' }).ok, true);
  assert.equal(post({ type: 'start', ...who }).duplicate, true);
  const res = post({ type: 'recording', ...who, qid: 'r1', prompt: 'The text.', durationSec: 59.6, mime: 'audio/webm;codecs=opus', audio, recordedAt: '2026-12-16T15:02:00Z' });
  assert.equal(res.ok, true, res.error);
  const again = post({ type: 'recording', ...who, qid: 'r1', mime: 'audio/webm', audio });
  assert.deepEqual(again, { ok: true, duplicate: true, url: 'https://drive/file/0' });
  assert.equal(files.length, 1);
  assert.equal(files[0].folder, `${ROOT}/3B/Ana Pérez · x7y8z9`);
  assert.equal(files[0].blob.name, 'Reading.webm');
  assert.equal(files[0].description, 'The text.');

  const reading = sheets.get('Reading');
  assert.equal(reading.data.length, 2);
  const row = reading.data[1];
  assert.deepEqual(row.slice(0, 4), ['Ana Pérez', '3B', '', 60]);
  assert.deepEqual(row.slice(4, 29), Array(25).fill(false), '25 boxes, none ticked');
  assert.equal(row[32], who.attempt);
  assert.equal(reading.formulas.get('2,3'), '=HYPERLINK("https://drive/file/0","▶ Listen")');
  assert.deepEqual([...reading.boxes], Array.from({ length: 25 }, (_, i) => `2,${5 + i}`));
  assert.equal(reading.formulas.get('2,30'), '=IF(COUNTIF(E2:AC2,TRUE)=0,"",COUNTIF(E2:AC2,TRUE))');

  // «Exams»: the score from the «Reading» tab and the percentage of 5 %.
  assert.equal(post({ type: 'finish', ...who, leftPage: 2, resumed: 1, finishedAt: '2026-12-16T15:04:00Z' }).ok, true);
  const exams = sheets.get('Exams');
  const exam = exams.data[1];
  assert.deepEqual([exam[1], exam[2], exam[3], exam[7], exam[8], exam[9], exam[10]],
    ['Ana Pérez', '3B', 'finished', 2, 1, `https://drive/${encodeURIComponent(`${ROOT}/3B/Ana Pérez · x7y8z9`)}`, who.attempt]);
  assert.equal(exams.formulas.get('2,5'), '=IFERROR(INDEX(\'Reading\'!AD:AD,MATCH($K2,\'Reading\'!AG:AG,0)),"—")');
  assert.equal(exams.formulas.get('2,6'), '=IF(ISNUMBER(E2),ROUND(E2*5/25,2),"")');
});

test('a reading that arrives without its start still gets the student a row in «Exams»', () => {
  const { post, sheets } = makeEnv();
  assert.equal(post({ type: 'recording', ...who, qid: 'r1', mime: 'audio/mp4', audio, recordedAt: '2026-12-16T15:02:00Z' }).ok, true);
  assert.equal(sheets.get('Exams').data.length, 2);
  assert.equal(sheets.get('Exams').data[1][3], 'started');
  assert.equal(sheets.get('Reading').data[0][4], '1. There must be another way\nIntonation', 'the tab is made with its headers');
  assert.equal(post({ type: 'start', ...who }).duplicate, true);
  assert.equal(post({ type: 'finish', ...who }).ok, true);
  assert.equal(sheets.get('Exams').data.length, 2);
});

test('no limit: any number of students, at the same time or not, and the same student again', () => {
  const { post, sheets, files } = makeEnv();
  const students = Array.from({ length: 60 }, (_, i) => ({ attempt: `class-${String(i).padStart(3, '0')}`, student: `Student ${i + 1}`, group: '3B' }));
  for (const s of students) assert.equal(post({ type: 'start', ...s }).ok, true);
  for (const s of students) assert.equal(post({ type: 'recording', ...s, qid: 'r1', mime: 'audio/webm', audio }).ok, true);
  assert.equal(post({ type: 'start', attempt: 'class-again', student: 'Student 1', group: '3B' }).ok, true);
  assert.equal(sheets.get('Exams').data.length, 1 + 61);
  assert.equal(sheets.get('Reading').data.length, 1 + 60);
  assert.equal(files.length, 60);
});

test('the sheet of the exam with three readings keeps its rows: its «Exams» becomes «Exams (old)»', () => {
  const { ctx, post, sheets } = makeEnv();
  const ss = ctx.SpreadsheetApp.getActiveSpreadsheet();
  // The teacher's sheet before: «Exams» with three readings, their tabs and «Patterns».
  const oldExam = ['2026-12-07', 'Old Student', '3B', 'finished', 10, 8, 12, '', '', '2026-12-07', 0, 0, 'https://drive/old', 'old-attempt'];
  const exams = ss.insertSheet('Exams');
  exams.appendRow(OLD_EXAM_HEADERS);
  exams.appendRow(oldExam);
  exams.getRange(2, 5).setFormula('=IFERROR(INDEX(\'Reading 1\'!T:T,MATCH($N2,\'Reading 1\'!W:W,0)),"—")');
  const r1 = ss.insertSheet('Reading 1');
  r1.appendRow(['Student', 'Group', 'Recording', 'Seconds', '1. My sister works at a bank.\nStatement']);
  r1.appendRow(['Old Student', '3B', '', 50, true]);
  ss.insertSheet('Patterns').appendRow(['Reading', 'Item']);
  ctx.setup();
  // Nothing of the old exam is lost or moved: its «Exams» has another name, and still points to its readings.
  assert.deepEqual(sheets.get('Exams (old)').data, [OLD_EXAM_HEADERS, oldExam]);
  assert.match(sheets.get('Exams (old)').formulas.get('2,5'), /'Reading 1'!T:T/);
  assert.deepEqual(sheets.get('Reading 1').data[1], ['Old Student', '3B', '', 50, true]);
  assert.equal(sheets.get('Patterns').data.length, 1);
  // This exam: its own «Exams» and «Reading».
  assert.deepEqual(sheets.get('Exams').data, [EXAM_HEADERS]);
  assert.equal(sheets.get('Reading').data.length, 1);
  post({ type: 'start', ...who });
  post({ type: 'recording', ...who, qid: 'r1', mime: 'audio/webm', audio });
  assert.equal(sheets.get('Exams').data.length, 2);
  assert.equal(sheets.get('Exams (old)').data.length, 2);
  // Running setup again changes nothing more.
  ctx.setup();
  assert.deepEqual([...sheets.keys()].sort(), ['Exams', 'Exams (old)', 'Items', 'Patterns', 'Reading', 'Reading 1', 'Rubric']);
  // A «Reading» tab with other words in bold (a later change of the text) keeps its rows too.
  sheets.get('Reading').data[0][4] = '1. Another text\nStress';
  ctx.setup();
  assert.equal(sheets.get('Reading (old)').data.length, 2);
  assert.equal(sheets.get('Reading').data.length, 1);
  assert.equal(sheets.get('Reading').data[0][4], '1. There must be another way\nIntonation');
  // An empty tab with other headers just gets the new ones.
  const { ctx: ctx2, sheets: sheets2 } = makeEnv();
  ctx2.SpreadsheetApp.getActiveSpreadsheet().insertSheet('Exams').appendRow(OLD_EXAM_HEADERS);
  ctx2.setup();
  assert.deepEqual(sheets2.get('Exams').data, [EXAM_HEADERS]);
  assert.equal(sheets2.get('Exams (old)'), undefined);
});

test('the teacher’s copy says what to listen for in every word in bold', { skip: !existsSync(PRIVATE) && 'the private copy is not here' }, () => {
  const priv = readFileSync(PRIVATE, 'utf8');
  const { ctx, sheets } = makeEnv(priv);
  assert.doesNotMatch(ctx.setup(), /no tiene/);
  assert.equal(JSON.parse(ctx.doGet().body).key, true);
  const items = sheets.get('Items').data.slice(1);
  assert.equal(items.length, 25);
  assert.ok(items.every((r) => r[4].length > 5), 'a note for every item');
  // The intonation items have their pitch levels, as text; the rest have none.
  for (const r of items) assert.equal(/^'[1-4]-/.test(r[3]), r[2] === 'Intonation', `${r[0]}. ${r[1]}`);
  const head = sheets.get('Reading').data[0].slice(4, 29);
  assert.ok(head.every((h) => h.split('\n').length >= 3), 'each column: the words, what they are graded on and what to listen for');
});

test('a demo is marked as one, and stays marked when it ends', () => {
  const { post, sheets } = makeEnv();
  post({ type: 'start', ...who, demo: true });
  assert.equal(sheets.get('Exams').data[1][3], 'demo');
  post({ type: 'finish', ...who });
  assert.equal(sheets.get('Exams').data[1][3], 'demo · finished');
});

test('bad requests are refused with a message', () => {
  const { post } = makeEnv();
  assert.match(post({ type: 'recording', ...who, qid: 'r2', mime: 'audio/webm', audio }).error, /Lectura desconocida/);
  assert.match(post({ type: 'recording', ...who, qid: 'r1', mime: 'text/html', audio }).error, /no es un audio/);
  assert.match(post({ type: 'recording', ...who, qid: 'r1', mime: 'audio/webm' }).error, /No llegó el audio/);
  assert.match(post({ type: 'answers', ...who, answers: [] }).error, /Pedido desconocido/);
  assert.match(post({ type: 'start', ...who, attempt: '../x' }).error, /Intento inválido/);
  assert.match(post({ type: 'start', ...who, student: ' ' }).error, /Falta el nombre/);
  assert.match(post({ type: 'nope' }).error, /Pedido desconocido/);
  const { post: post2, sheets } = makeEnv();
  post2({ type: 'start', ...who, student: '=IMPORTXML("x")' });
  assert.equal(sheets.get('Exams').data[1][1], '\'=IMPORTXML("x")');
});

test('the code still works if the editor joins its lines (only block comments)', () => {
  assert.doesNotThrow(() => new vm.Script(code.replace(/\n/g, ' ')));
  if (existsSync(PRIVATE)) assert.doesNotThrow(() => new vm.Script(readFileSync(PRIVATE, 'utf8').replace(/\n/g, ' ')));
});

test('the parts are the whole Code.gs, in order, and short', () => {
  for (const dir of [DIR, ...(existsSync(PRIVATE) ? [new URL('private/', DIR)] : [])]) {
    const whole = readFileSync(new URL('Code.gs', dir), 'utf8');
    const names = readdirSync(new URL('partes/', dir)).filter((f) => f.endsWith('.gs')).sort((a, b) => parseInt(a.match(/\d+/)) - parseInt(b.match(/\d+/)));
    const parts = names.map((n) => stripMarkers(readFileSync(new URL(`partes/${n}`, dir), 'utf8')));
    assert.deepEqual(parts, splitCode(whole), 'run: npm run gs');
    assert.ok(parts.length <= 6, `${parts.length} parts`);
    for (const p of parts) {
      assert.doesNotThrow(() => new vm.Script(p), 'each part is complete code');
      assert.ok(p.split('\n').length <= MAX_LINES, `a part has ${p.split('\n').length} lines`);
    }
    // The parts work one after the other, as the Apps Script editor loads them.
    const { ctx } = makeEnv(parts.join('\n\n'));
    assert.match(ctx.setup(), /Listo/);
  }
});
