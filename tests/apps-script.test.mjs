import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import vm from 'node:vm';
import { splitCode, stripMarkers, MAX_LINES } from '../scripts/split-gs.mjs';
import { metaRows, patternRows } from '../scripts/exam-gs.mjs';
import { READINGS, RESPONSES, TOTAL_POINTS, WEIGHT } from '../js/format.js';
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
const TABS = ['Exams', 'Reading 1', 'Reading 2', 'Reading 3', 'Patterns', 'Rubric'];
const EXAM_HEADERS = ['Started', 'Student', 'Group', 'Status', 'Reading 1', 'Reading 2', 'Reading 3', 'Total (of 45)',
  'Percentage (of 5 %)', 'Finished', 'Left the page', 'Restarts', 'Folder', 'Attempt'];

test('setup makes the tabs, the patterns, the rubric and the Drive folder', () => {
  const { ctx, sheets, folders } = makeEnv();
  assert.match(ctx.setup(), /^Listo: hojas Exams, Reading 1, Reading 2, Reading 3, Patterns y Rubric/);
  assert.match(ctx.setup(), /no tiene los números/, 'the public copy says it has no pitch levels');
  assert.deepEqual([...sheets.keys()], TABS);
  assert.deepEqual(sheets.get('Exams').data[0], EXAM_HEADERS);
  // Each reading: the student, the recording, a column for each sentence, the score.
  const head = sheets.get('Reading 2').data[0];
  assert.equal(head.length, 23);
  assert.deepEqual(head.slice(0, 4), ['Student', 'Group', 'Recording', 'Seconds']);
  assert.equal(head[4], '1. Where did you park the car?\nWh-question', 'the public copy: no pitch levels');
  assert.equal(head[18], '15. Sit down, PETER.\nCommand + direct address');
  assert.deepEqual(head.slice(19), ['Score (of 15)', 'Comments', 'Recorded', 'Attempt']);
  assert.deepEqual(sheets.get('Reading 1').frozen, { rows: 1, cols: 3 });
  const patterns = sheets.get('Patterns').data;
  assert.equal(patterns.length, 1 + patternRows().length);
  assert.ok(patterns.slice(1).every((r) => r[4] === '' && r[5] === ''), 'the public copy has no pitch levels');
  assert.deepEqual(patterns[1].slice(0, 4), ['Reading 1', 1, 'My sister works at a bank.', 'Statement']);
  const rubric = sheets.get('Rubric').data;
  assert.equal(rubric.length, 4);
  assert.match(rubric[1][1], /tick the box of each sentence said with the intonation of its pattern: the Score is the number of ticks, 0 to 15\./);
  assert.match(rubric[3][1], /^45 points, 5 % of the course\. Percentage = points × 5 ÷ 45, rounded to two decimals\.$/);
  assert.ok(folders.has(ROOT));
  const info = JSON.parse(ctx.doGet().body);
  assert.deepEqual(info, { ok: true, app: 'Intonation Exam', sheet: 'Intonation Exam 2026', version: 1, key: false });
  assert.equal(info.app, SCRIPT_APP);
  assert.ok(info.version >= SCRIPT_VERSION);
  // Running setup again keeps the students' rows.
  sheets.get('Reading 1').data.push(['Ana']);
  ctx.setup();
  assert.equal(sheets.get('Reading 1').data[1][0], 'Ana');
});

test('the exam in the script is the one on the page', () => {
  const { ctx } = makeEnv();
  assert.deepEqual(plainJSON(vm.runInContext('READINGS_META', ctx)), metaRows(), 'run: npm run gs');
  assert.deepEqual(plainJSON(ctx.patternRows_()), patternRows(), 'run: npm run gs');
  assert.deepEqual(plainJSON(vm.runInContext('QUESTIONS', ctx)), RESPONSES.map((r) => r.id));
  assert.equal(vm.runInContext('TOTAL', ctx), TOTAL_POINTS);
  assert.equal(vm.runInContext('WEIGHT', ctx), WEIGHT);
  // The columns the script writes to are the ones its headers name.
  const EX = plainJSON(vm.runInContext('EX', ctx));
  const RD = plainJSON(vm.runInContext('RD', ctx));
  const exams = vm.runInContext('SHEETS.exams.headers', ctx);
  assert.deepEqual([...exams], EXAM_HEADERS);
  assert.deepEqual([EX.status, EX.first, EX.total, EX.pct, EX.finished, EX.left, EX.restarts, EX.folder, EX.attempt].map((c) => exams[c - 1]),
    ['Status', 'Reading 1', 'Total (of 45)', 'Percentage (of 5 %)', 'Finished', 'Left the page', 'Restarts', 'Folder', 'Attempt']);
  for (const r of READINGS) {
    const head = ctx.readingHeaders_(r.id);
    assert.deepEqual([RD.recording, RD.seconds, RD.score, RD.comments, RD.recorded, RD.attempt].map((c) => head[c - 1]),
      ['Recording', 'Seconds', 'Score (of 15)', 'Comments', 'Recorded', 'Attempt']);
    assert.equal(RD.score - RD.first, r.sentences.length, 'a column for each sentence');
  }
  assert.deepEqual(['A', 'E', 'N', 'T', 'W', 'Z', 'AA', 'AD'].map((_, i) => ctx.col_([1, 5, 14, 20, 23, 26, 27, 30][i])), ['A', 'E', 'N', 'T', 'W', 'Z', 'AA', 'AD']);
});

test('an exam: start, three readings in the student’s folder, a box for each sentence, finish', () => {
  const { ctx, post, sheets, files } = makeEnv();
  ctx.setup();
  assert.equal(post({ type: 'start', ...who, startedAt: '2026-12-10T15:00:00Z' }).ok, true);
  assert.equal(post({ type: 'start', ...who }).duplicate, true);
  for (const r of RESPONSES) {
    const res = post({ type: 'recording', ...who, qid: r.id, prompt: `1. Sentence of ${r.id}.`, durationSec: 49.6, mime: 'audio/webm;codecs=opus', audio, recordedAt: '2026-12-10T15:03:00Z' });
    assert.equal(res.ok, true, res.error);
  }
  const again = post({ type: 'recording', ...who, qid: 'r2', mime: 'audio/webm', audio });
  assert.deepEqual(again, { ok: true, duplicate: true, url: 'https://drive/file/1' });
  assert.equal(files.length, 3);
  assert.equal(files[0].folder, `${ROOT}/3B/Ana Pérez · x7y8z9`);
  assert.deepEqual(files.map((f) => f.blob.name), ['Reading 1.webm', 'Reading 2.webm', 'Reading 3.webm']);
  assert.equal(files[2].description, '1. Sentence of r3.');

  const r1 = sheets.get('Reading 1');
  assert.equal(r1.data.length, 2);
  const row = r1.data[1];
  assert.deepEqual(row.slice(0, 4), ['Ana Pérez', '3B', '', 50]);
  assert.deepEqual(row.slice(4, 19), Array(15).fill(false), 'fifteen boxes, none ticked');
  assert.equal(row[22], who.attempt);
  assert.equal(r1.formulas.get('2,3'), '=HYPERLINK("https://drive/file/0","▶ Listen")');
  assert.deepEqual([...r1.boxes], Array.from({ length: 15 }, (_, i) => `2,${5 + i}`));
  assert.equal(r1.formulas.get('2,20'), '=IF(COUNTIF(E2:S2,TRUE)=0,"",COUNTIF(E2:S2,TRUE))');

  // «Exams»: each reading's score from its tab, the total of 45 and the percentage of 5 %.
  assert.equal(post({ type: 'finish', ...who, leftPage: 2, resumed: 1, finishedAt: '2026-12-10T15:09:00Z' }).ok, true);
  const exams = sheets.get('Exams');
  const exam = exams.data[1];
  assert.deepEqual([exam[1], exam[2], exam[3], exam[10], exam[11], exam[12], exam[13]],
    ['Ana Pérez', '3B', 'finished', 2, 1, `https://drive/${encodeURIComponent(`${ROOT}/3B/Ana Pérez · x7y8z9`)}`, who.attempt]);
  assert.equal(exams.formulas.get('2,5'), '=IFERROR(INDEX(\'Reading 1\'!T:T,MATCH($N2,\'Reading 1\'!W:W,0)),"—")');
  assert.equal(exams.formulas.get('2,7'), '=IFERROR(INDEX(\'Reading 3\'!T:T,MATCH($N2,\'Reading 3\'!W:W,0)),"—")');
  assert.equal(exams.formulas.get('2,8'), '=IF(COUNT(E2:G2)=0,"",SUM(E2:G2))');
  assert.equal(exams.formulas.get('2,9'), '=IF(H2="","",ROUND(H2*5/45,2))');
});

test('a reading that arrives without its start still gets the student a row in «Exams»', () => {
  const { post, sheets } = makeEnv();
  assert.equal(post({ type: 'recording', ...who, qid: 'r3', mime: 'audio/mp4', audio, recordedAt: '2026-12-10T15:03:00Z' }).ok, true);
  assert.equal(sheets.get('Exams').data.length, 2);
  assert.equal(sheets.get('Exams').data[1][3], 'started');
  assert.equal(sheets.get('Reading 3').data[0][4], '1. Please wait outside.\nRequest', 'the tab is made with its headers');
  assert.equal(post({ type: 'start', ...who }).duplicate, true);
  assert.equal(post({ type: 'finish', ...who }).ok, true);
  assert.equal(sheets.get('Exams').data.length, 2);
});

test('the teacher’s copy has the pitch levels of every sentence', { skip: !existsSync(PRIVATE) && 'the private copy is not here' }, () => {
  const priv = readFileSync(PRIVATE, 'utf8');
  const { ctx, sheets } = makeEnv(priv);
  assert.doesNotMatch(ctx.setup(), /no tiene/);
  assert.equal(JSON.parse(ctx.doGet().body).key, true);
  const patterns = sheets.get('Patterns').data.slice(1);
  assert.equal(patterns.length, 45);
  assert.ok(patterns.every((r) => /^'[1-4]-/.test(r[4])), 'every sentence has its pitch levels, as text');
  for (const name of ['Reading 1', 'Reading 2', 'Reading 3']) {
    const head = sheets.get(name).data[0].slice(4, 19);
    assert.ok(head.every((h) => /^\d+\. .+\n.+\n[1-4]-/.test(h)), `${name}: the sentence, its pattern and its pitch levels`);
  }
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
  assert.match(post({ type: 'recording', ...who, qid: 'r4', mime: 'audio/webm', audio }).error, /Lectura desconocida/);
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
