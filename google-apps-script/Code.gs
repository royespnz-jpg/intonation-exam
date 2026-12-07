/*
 * ── Intonation Exam · Google Apps Script ──
 *
 * Recibe las grabaciones del examen de entonación (Readings 1, 2 y 3) y las
 * guarda en tu Google Drive y en esta planilla. Cada lectura tiene su hoja,
 * con una fila por estudiante: ▶ Listen y una casilla por oración. Marcá las
 * oraciones que dijo con su patrón y la nota se suma sola. La hoja Exams junta
 * las tres lecturas, el total y el porcentaje del curso.
 *
 * Los números de cada patrón solo están en tu copia del script (en los
 * encabezados de cada lectura y en la hoja Patterns), nunca en la página ni en
 * el repositorio: pegá la copia que te mandaron, no la del repositorio.
 *
 * Instalación (una vez):
 *   1. Creá una planilla nueva (sheets.new) → Extensiones → Apps Script.
 *   2. Borrá lo que haya, pegá todo este archivo (o las partes, en orden) y guardá.
 *   3. Elegí la función «setup» → ▶ Ejecutar → aceptá los permisos.
 *   4. Implementar → Nueva implementación → Aplicación web · Ejecutar como: Yo ·
 *      Quién tiene acceso: Cualquier persona → copiá la URL que termina en /exec.
 * Si cambiás este código: Implementar → Administrar implementaciones → ✏ →
 * Nueva versión.
 */

const APP = 'Intonation Exam';
const VERSION = 1;
const ROOT_FOLDER = 'Intonation Exam — Recordings';
const MAX_AUDIO_BYTES = 20 * 1024 * 1024;

const SHEETS = {
  exams: {
    name: 'Exams',
    get headers() {
      return ['Started', 'Student', 'Group', 'Status'].concat(READINGS_META.map(function (r) { return r[1]; }), [
        'Total (of ' + TOTAL + ')', 'Percentage (of ' + WEIGHT + ' %)', 'Finished', 'Left the page', 'Restarts', 'Folder', 'Attempt',
      ]);
    },
  },
  patterns: {
    name: 'Patterns',
    headers: ['Reading', 'Item', 'Sentence (words in bold in CAPITALS)', 'Pattern', 'Pitch levels', 'Note'],
  },
  rubric: {
    name: 'Rubric',
    headers: ['Part', 'How to score'],
  },
};
/* Columns of «Exams» (three readings) and of each reading's tab (fifteen sentences). */
const EX = { status: 4, first: 5, total: 8, pct: 9, finished: 10, left: 11, restarts: 12, folder: 13, attempt: 14 };
const RD = { recording: 3, seconds: 4, first: 5, score: 20, comments: 21, recorded: 22, attempt: 23 };

/* exam:start */
/* The exam, as the page shows it. Made from js/format.js: npm run gs. */
const READINGS_META = [
  ["r1","Reading 1",15],
  ["r2","Reading 2",15],
  ["r3","Reading 3",15],
];
const QUESTIONS = READINGS_META.map(function (r) { return r[0]; });
const LABELS = {};
const MAX = {};
READINGS_META.forEach(function (r) { LABELS[r[0]] = r[1]; MAX[r[0]] = r[2]; });
const TOTAL = 45;
const WEIGHT = 5;

/* ✂ */

/* Every sentence and its pattern (the «Patterns» tab and the headers of each reading’s tab);
   the pitch levels only in the teacher’s copy. */
const PATTERNS_1 = [
  ["Reading 1",1,"My sister works at a bank.","Statement","",""],
  ["Reading 1",2,"Did you call the doctor?","Yes-no question","",""],
  ["Reading 1",3,"They’re getting married when?","Echo question","",""],
  ["Reading 1",4,"My car is older than yours.","Comparison","",""],
  ["Reading 1",5,"WE didn’t break the window.","Implicit contrast","",""],
  ["Reading 1",6,"THE BUS WAS FULL; I walked home.","Nonfinal: distantly connected","",""],
  ["Reading 1",7,"She likes cats, dogs, and birds.","Series with and","",""],
  ["Reading 1",8,"You can walk, run, or swim.","Alternatives with or","",""],
  ["Reading 1",9,"Do you want rice, or beans?","Alternative question requiring a choice","",""],
  ["Reading 1",10,"Do you have brothers, or sisters?","Double yes-no question","",""],
  ["Reading 1",11,"LAURA, the taxi is waiting.","Direct address","",""],
  ["Reading 1",12,"You don’t eat meat, DO YOU?","Tag question (real question)","",""],
  ["Reading 1",13,"You’re tired, AREN’T YOU?","Tag question (agreement expected)","",""],
  ["Reading 1",14,"Did THEY cancel the class?","Focus","",""],
  ["Reading 1",15,"AS SOON AS I SAT DOWN, the phone rang.","Nonfinal: suspense","",""],
];
const PATTERNS_2 = [
  ["Reading 2",1,"Where did you park the car?","Wh-question","",""],
  ["Reading 2",2,"You sold your bike?","Yes-no question (statement word order)","",""],
  ["Reading 2",3,"You paid how much?","Echo question","",""],
  ["Reading 2",4,"I asked for water, not juice.","Contrast","",""],
  ["Reading 2",5,"TUESDAY is better for me.","Implicit contrast","",""],
  ["Reading 2",6,"BEFORE YOU LEAVE, turn off the lights.","Nonfinal: closely connected","",""],
  ["Reading 2",7,"I visited Rome, Paris, and London.","Series with and","",""],
  ["Reading 2",8,"Bring a sandwich, a salad, or some fruit.","Alternatives with or","",""],
  ["Reading 2",9,"Is your dog a boy, or a girl?","Alternative question requiring a choice","",""],
  ["Reading 2",10,"Can you ski, or skate?","Double yes-no question","",""],
  ["Reading 2",11,"DANIEL, your coffee is cold.","Direct address","",""],
  ["Reading 2",12,"The game starts at eight, DOESN’T IT?","Tag question (real question)","",""],
  ["Reading 2",13,"You love chocolate, DON’T YOU?","Tag question (agreement expected)","",""],
  ["Reading 2",14,"Are you taking the EARLY flight?","Focus","",""],
  ["Reading 2",15,"Sit down, PETER.","Command + direct address","",""],
];
const PATTERNS_3 = [
  ["Reading 3",1,"Please wait outside.","Request","",""],
  ["Reading 3",2,"Are you ready for the trip?","Yes-no question","",""],
  ["Reading 3",3,"She bought a what?","Echo question","",""],
  ["Reading 3",4,"Trains are faster than buses.","Comparison","",""],
  ["Reading 3",5,"SHE paid for dinner.","Implicit contrast","",""],
  ["Reading 3",6,"WHEN I LOOKED UP, he was gone.","Nonfinal: suspense","",""],
  ["Reading 3",7,"We need plates, cups, and napkins.","Series with and","",""],
  ["Reading 3",8,"Wear a hat, a scarf, or gloves.","Alternatives with or","",""],
  ["Reading 3",9,"Is your car black, or white?","Alternative question requiring a choice","",""],
  ["Reading 3",10,"Would you like some milk, or sugar?","Double yes-no question","",""],
  ["Reading 3",11,"ANDREA, the phone is for you.","Direct address","",""],
  ["Reading 3",12,"You haven’t seen my glasses, HAVE YOU?","Tag question (real question)","",""],
  ["Reading 3",13,"The kids were great, WEREN’T THEY?","Tag question (agreement expected)","",""],
  ["Reading 3",14,"Did you lose ANOTHER umbrella?","Focus","",""],
  ["Reading 3",15,"IF IT RAINS TOMORROW, we’ll stay home.","Nonfinal: closely connected","",""],
];

function patternRows_() {
  return [].concat(PATTERNS_1, PATTERNS_2, PATTERNS_3);
}
/* exam:end */

/* ✂ */

function setup() {
  return withLock_(function () {
    sheet_('exams');
    QUESTIONS.forEach(function (q) { readingSheet_(q, true); });
    reference_('patterns', patternRows_().map(function (r) {
      return r.slice(0, 4).concat([asText_(r[4]), r[5]]);
    }), [110, 50, 340, 250, 190, 300]);
    reference_('rubric', rubric_(), [170, 700]);
    rootFolder_();
    const msg = 'Listo: hojas Exams, ' + QUESTIONS.map(function (q) { return LABELS[q]; }).join(', ') +
      ', Patterns y Rubric, y la carpeta «' + ROOT_FOLDER + '» en tu Drive.' +
      (hasKey_() ? '' : ' OJO: esta copia no tiene los números de los patrones.') + ' Ahora implementá la aplicación web.';
    Logger.log(msg);
    return msg;
  });
}

function rubric_() {
  return [
    ['Readings 1, 2 and 3', 'Each reading has its tab, with a row for each student. Press ▶ Listen and tick the box of each ' +
      'sentence said with the intonation of its pattern: the Score is the number of ticks, 0 to ' + MAX[QUESTIONS[0]] +
      '. The header of each column has the sentence, its pattern and its pitch levels (they are also on the «Patterns» tab). ' +
      'If no sentence of a reading is right, type 0 in its Score.'],
    ['Exams', 'The score of each reading, the total and the percentage appear by themselves. “—”: that reading was not ' +
      'recorded. Blank: it is not scored yet.'],
    ['Total', TOTAL + ' points, ' + WEIGHT + ' % of the course. Percentage = points × ' + WEIGHT + ' ÷ ' + TOTAL +
      ', rounded to two decimals.'],
  ];
}

/* True when this copy has the pitch levels (the teacher's copy). */
function hasKey_() {
  return patternRows_().every(function (r) { return r[4] !== ''; });
}

function onOpen() {
  SpreadsheetApp.getUi().createMenu(APP).addItem('Configurar (setup)', 'setup').addToUi();
}

function doGet() {
  const name = SpreadsheetApp.getActiveSpreadsheet().getName();
  return json_({ ok: true, app: APP, sheet: name, version: VERSION, key: hasKey_() });
}

function doPost(e) {
  try {
    const data = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    if (data.type === 'start') return json_(withLock_(function () { return start_(data); }));
    if (data.type === 'recording') return json_(recording_(data));
    if (data.type === 'finish') return json_(withLock_(function () { return finish_(data); }));
    throw new Error('Pedido desconocido: ' + String(data.type));
  } catch (err) {
    return json_({ ok: false, error: err.message });
  }
}

/* ─── requests ─── */

function start_(d) {
  const who = person_(d);
  const sheet = sheet_('exams');
  if (findRow_(sheet, EX.attempt, who.attempt)) return { ok: true, duplicate: true };
  addExam_(sheet, who, d.startedAt, d.demo ? 'demo' : 'started');
  return { ok: true };
}

function finish_(d) {
  const who = person_(d);
  const sheet = sheet_('exams');
  const row = findRow_(sheet, EX.attempt, who.attempt) || addExam_(sheet, who, d.finishedAt, 'started');
  const status = sheet.getRange(row, EX.status);
  status.setValue(String(status.getValue()).indexOf('demo') === 0 ? 'demo · finished' : 'finished');
  sheet.getRange(row, EX.finished).setValue(date_(d.finishedAt));
  sheet.getRange(row, EX.left).setValue(Number(d.leftPage) || 0);
  sheet.getRange(row, EX.restarts).setValue(Number(d.resumed) || 0);
  return { ok: true };
}

/* A row of «Exams»: the score of each reading comes from its tab; then the total and the percentage. */
function addExam_(sheet, who, when, status) {
  const row = [date_(when), text_(who.student), text_(who.group), status];
  while (row.length < EX.folder - 1) row.push('');
  sheet.appendRow(row.concat([studentFolder_(who).getUrl(), who.attempt]));
  const r = sheet.getLastRow();
  sheet.getRange(r, EX.first, 1, EX.pct - EX.first + 1).setFormulas([examFormulas_(r)]);
  return r;
}

function examFormulas_(r) {
  const a = '$' + col_(EX.attempt) + r;
  const scores = QUESTIONS.map(function (q) {
    const tab = "'" + LABELS[q] + "'!";
    return '=IFERROR(INDEX(' + tab + col_(RD.score) + ':' + col_(RD.score) + ',MATCH(' + a + ',' + tab +
      col_(RD.attempt) + ':' + col_(RD.attempt) + ',0)),"—")';
  });
  const all = col_(EX.first) + r + ':' + col_(EX.total - 1) + r;
  const total = col_(EX.total) + r;
  return scores.concat([
    '=IF(COUNT(' + all + ')=0,"",SUM(' + all + '))',
    '=IF(' + total + '="","",ROUND(' + total + '*' + WEIGHT + '/' + TOTAL + ',2))',
  ]);
}

/* ✂ */

function recording_(d) {
  const who = person_(d);
  if (QUESTIONS.indexOf(d.qid) < 0) throw new Error('Lectura desconocida.');
  const mime = String(d.mime || '').split(';')[0];
  if (mime.indexOf('audio/') !== 0) throw new Error('Eso no es un audio.');
  if (!d.audio) throw new Error('No llegó el audio.');
  const bytes = Utilities.base64Decode(d.audio);
  if (bytes.length > MAX_AUDIO_BYTES) throw new Error('La grabación es demasiado grande.');

  /* The same reading sent again (the first one did arrive) gets the same file back. */
  const sheet = readingSheet_(d.qid);
  const existing = findResponse_(sheet, who.attempt);
  if (existing) return { ok: true, duplicate: true, url: existing };

  const ext = /mp4|m4a|aac/.test(d.mime) ? 'm4a' : /ogg/.test(d.mime) ? 'ogg' : 'webm';
  const file = studentFolder_(who).createFile(Utilities.newBlob(bytes, mime, LABELS[d.qid] + '.' + ext));
  file.setDescription(String(d.prompt || '').slice(0, 1000));
  const url = file.getUrl();

  withLock_(function () {
    if (findResponse_(sheet, who.attempt)) return;
    const row = [text_(who.student), text_(who.group), '', Math.round(Number(d.durationSec) || 0)];
    for (let i = 0; i < MAX[d.qid]; i++) row.push(false);
    sheet.appendRow(row.concat(['', '', date_(d.recordedAt), who.attempt]));
    const r = sheet.getLastRow();
    sheet.getRange(r, RD.recording).setFormula('=HYPERLINK("' + url + '","▶ Listen")');
    /* A box for each sentence; the Score counts the ticked ones (blank until the first tick). */
    sheet.getRange(r, RD.first, 1, MAX[d.qid]).insertCheckboxes();
    const boxes = col_(RD.first) + r + ':' + col_(RD.first + MAX[d.qid] - 1) + r;
    sheet.getRange(r, RD.score).setFormula('=IF(COUNTIF(' + boxes + ',TRUE)=0,"",COUNTIF(' + boxes + ',TRUE))');
    /* The start may not have arrived: the student still gets a row in «Exams». */
    const exams = sheet_('exams');
    if (!findRow_(exams, EX.attempt, who.attempt)) addExam_(exams, who, d.recordedAt, 'started');
  });
  return { ok: true, url: url, id: file.getId() };
}

/* A reading's tab. Its headers (each sentence, its pattern and, in the teacher's copy, its pitch
   levels) are written when it is made and each time setup runs. */
function readingSheet_(qid, refresh) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(LABELS[qid]);
  if (sheet && !refresh) return sheet;
  if (!sheet) sheet = ss.insertSheet(LABELS[qid]);
  const headers = readingHeaders_(qid);
  sheet.getRange(1, 1, 1, headers.length).setValues([headers]).setFontWeight('bold');
  sheet.setFrozenRows(1);
  try {
    sheet.setFrozenColumns(RD.recording);
    sheet.getRange(1, 1, 1, headers.length).setWrap(true).setVerticalAlignment('top');
    sheet.setColumnWidth(1, 190);
    sheet.setColumnWidths(RD.first, MAX[qid], 150);
    sheet.setColumnWidth(RD.comments, 220);
  } catch (err) {
    Logger.log('Format: ' + err.message);
  }
  return sheet;
}

function readingHeaders_(qid) {
  const rows = patternRows_().filter(function (r) { return r[0] === LABELS[qid]; });
  return ['Student', 'Group', 'Recording', 'Seconds'].concat(rows.map(function (r) {
    return r[1] + '. ' + r[2] + '\n' + r[3] + (r[4] ? '\n' + r[4] : '');
  }), ['Score (of ' + MAX[qid] + ')', 'Comments', 'Recorded', 'Attempt']);
}

/* The recording link of a reading already saved, or ''. */
function findResponse_(sheet, attempt) {
  const row = findRow_(sheet, RD.attempt, attempt);
  if (!row) return '';
  const m = String(sheet.getRange(row, RD.recording).getFormula()).match(/HYPERLINK\("([^"]+)"/);
  return m ? m[1] : 'saved';
}

/* ✂ */

/* ─── helpers ─── */

function person_(d) {
  const attempt = String(d.attempt || '');
  if (!/^[\w-]{6,40}$/.test(attempt)) throw new Error('Intento inválido.');
  const student = String(d.student || '').trim().slice(0, 80);
  if (!student) throw new Error('Falta el nombre.');
  const group = String(d.group || '').trim().slice(0, 40);
  return { attempt: attempt, student: student, group: group };
}

/* The Patterns and Rubric tabs are rewritten each time setup runs. */
function reference_(key, rows, widths) {
  const sheet = sheet_(key);
  const headers = SHEETS[key].headers;
  if (sheet.getLastRow() > 0) {
    sheet.getRange(1, 1, sheet.getLastRow(), Math.max(sheet.getLastColumn(), headers.length)).clearContent();
  }
  sheet.getRange(1, 1, 1, headers.length).setValues([headers]).setFontWeight('bold');
  sheet.getRange(2, 1, rows.length, rows[0].length).setValues(rows);
  try {
    sheet.getRange(1, 1, rows.length + 1, headers.length).setWrap(true).setVerticalAlignment('top');
    widths.forEach(function (w, i) { sheet.setColumnWidth(i + 1, w); });
  } catch (err) {
    Logger.log('Format: ' + err.message);
  }
}

function sheet_(key) {
  const def = SHEETS[key];
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(def.name);
  if (!sheet) {
    sheet = ss.insertSheet(def.name);
    sheet.getRange(1, 1, 1, def.headers.length).setValues([def.headers]).setFontWeight('bold');
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function findRow_(sheet, col, value) {
  const last = sheet.getLastRow();
  if (last < 2) return 0;
  const values = sheet.getRange(2, col, last - 1, 1).getValues();
  for (let i = values.length - 1; i >= 0; i--) {
    if (String(values[i][0]) === value) return i + 2;
  }
  return 0;
}

/* A column's letter: 1 → A, 23 → W. */
function col_(n) {
  return n > 26 ? col_(Math.floor((n - 1) / 26)) + col_(((n - 1) % 26) + 1) : String.fromCharCode(64 + n);
}

/* The exam's folder. The script remembers which one it is, so a second
   folder with the same name is never made (and it can be renamed or moved). */
function rootFolder_() {
  const props = PropertiesService.getScriptProperties();
  const id = props.getProperty('ROOT_FOLDER_ID');
  if (id) {
    try {
      const kept = DriveApp.getFolderById(id);
      if (!kept.isTrashed()) return kept;
    } catch (err) {
      Logger.log('The folder is gone: making it again.');
    }
  }
  const it = DriveApp.getFoldersByName(ROOT_FOLDER);
  const folder = it.hasNext() ? it.next() : DriveApp.createFolder(ROOT_FOLDER);
  props.setProperty('ROOT_FOLDER_ID', folder.getId());
  return folder;
}

/* ✂ */

function childFolder_(parent, name) {
  const it = parent.getFoldersByName(name);
  return it.hasNext() ? it.next() : parent.createFolder(name);
}

/* Intonation Exam — Recordings / <group> / <student> · <attempt> */
function studentFolder_(who) {
  const group = childFolder_(rootFolder_(), who.group || 'No group');
  return childFolder_(group, who.student.replace(/[\\/:*?"<>|]/g, '-') + ' · ' + who.attempt.slice(-6));
}

function withLock_(fn) {
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    return fn();
  } finally {
    lock.releaseLock();
  }
}

/* Pitch numbers stay text: the sheet would read numbers joined by hyphens as a date. */
function asText_(s) {
  s = String(s || '');
  return s ? "'" + s : '';
}

/* Text that looks like a formula is kept as text. */
function text_(s) {
  s = String(s || '');
  return /^[=+\-@]/.test(s) ? "'" + s : s;
}

function date_(iso) {
  const d = new Date(iso);
  return isNaN(d) ? new Date() : d;
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
