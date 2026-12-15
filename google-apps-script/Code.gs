/*
 * ── Intonation Exam · Google Apps Script ──
 *
 * Recibe las grabaciones del examen (un texto leído en voz alta) y las guarda
 * en tu Google Drive y en esta planilla. La hoja «Reading» tiene una fila por
 * estudiante: ▶ Listen y una casilla por cada grupo de palabras en negrita (25,
 * cada uno un patrón de entonación). Marcá los que dijo con su patrón y la nota
 * se suma sola. La hoja Exams junta la nota y el porcentaje del curso.
 *
 * Los niveles de tono de cada uno solo están en tu copia del script (en los
 * encabezados de «Reading» y en la hoja «Items»), nunca en la página ni en el
 * repositorio: pegá la copia que te mandaron, no la del repositorio.
 *
 * Instalación (una vez):
 *   1. Creá una planilla nueva (sheets.new) → Extensiones → Apps Script.
 *   2. Borrá lo que haya, pegá todo este archivo (o las partes, en orden) y guardá.
 *   3. Elegí la función «setup» → ▶ Ejecutar → aceptá los permisos.
 *   4. Implementar → Nueva implementación → Aplicación web · Ejecutar como: Yo ·
 *      Quién tiene acceso: Cualquier persona → copiá la URL que termina en /exec.
 * Si cambiás este código: ejecutá «setup» otra vez y después Implementar →
 * Administrar implementaciones → ✏ → Nueva versión. Las hojas de un examen
 * anterior quedan como estaban (su hoja Exams pasa a llamarse «Exams (old)»).
 */

const APP = 'Intonation Exam';
const VERSION = 2;
const ROOT_FOLDER = 'Intonation Exam — Recordings';
const MAX_AUDIO_BYTES = 20 * 1024 * 1024;

/* exam:start */
/* The exam, as the page shows it, and every thought group in bold with its intonation pattern;
   the pitch levels only in the teacher’s copy. Made from js/format.js: npm run gs. */
const READINGS_META = [
  ["r1","Reading",25],
];
const QUESTIONS = READINGS_META.map(function (r) { return r[0]; });
const LABELS = {};
const MAX = {};
READINGS_META.forEach(function (r) { LABELS[r[0]] = r[1]; MAX[r[0]] = r[2]; });
const TOTAL = 25;
const WEIGHT = 5;
const ITEMS = [
  [1,"There must be another way","Statement","",""],
  [2,"trying to imitate it as closely as possible","Statement","",""],
  [3,"I could make the sounds","Nonfinal: closely connected","",""],
  [4,"the rhythm, the pitch, and the musicality","Series with and","",""],
  [5,"I kept falling short","Statement","",""],
  [6,"I didn’t want to do impressions","Nonfinal: closely connected","",""],
  [7,"and copy someone else’s voice","Statement","",""],
  [8,"to speak, understand, and be understood","Series with and","",""],
  [9,"just like any natural-born German would","Statement","",""],
  [10,"So I practiced hard","Nonfinal: closely connected","",""],
  [11,"and did lots of research","Statement","",""],
  [12,"One day","Nonfinal: suspense","",""],
  [13,"I finally figured it out","Statement","",""],
  [14,"The solution was simple","Statement","",""],
  [15,"I only needed three things","Nonfinal: suspense","",""],
  [16,"the audio, the printed text, and a pencil","Series with and","",""],
  [17,"To learn words","Nonfinal: closely connected","",""],
  [18,"we have written language and dictionaries","Statement","",""],
  [19,"To learn sounds","Nonfinal: closely connected","",""],
  [20,"we have romanization and the International Phonetic Alphabet (IPA)","Statement","",""],
  [21,"For intonation patterns...","Nonfinal: suspense","",""],
  [22,"nothing","Statement","",""],
  [23,"so it can be studied and learned just like words and sounds are","Statement","",""],
  [24,"Ready?","Yes-no question","",""],
  [25,"Let’s get started","Command","",""],
];
/* exam:end */

const SHEETS = {
  exams: {
    name: 'Exams',
    get headers() {
      return ['Started', 'Student', 'Group', 'Status', 'Score (of ' + TOTAL + ')', 'Percentage (of ' + WEIGHT + ' %)',
        'Finished', 'Left the page', 'Restarts', 'Folder', 'Attempt'];
    },
  },
  items: {
    name: 'Items',
    headers: ['Item', 'Words in bold', 'Intonation pattern', 'Pitch levels', 'What to listen for'],
  },
  rubric: {
    name: 'Rubric',
    headers: ['Part', 'How to score'],
  },
};
/* Columns of «Exams», and of «Reading»: a box for each group of words in bold, then the Score. */
const EX = { status: 4, score: 5, pct: 6, finished: 7, left: 8, restarts: 9, folder: 10, attempt: 11 };
const RD = { recording: 3, seconds: 4, first: 5, score: 5 + TOTAL, comments: 6 + TOTAL, recorded: 7 + TOTAL, attempt: 8 + TOTAL };

/* ✂ */

function setup() {
  return withLock_(function () {
    examsSheet_();
    QUESTIONS.forEach(function (q) { readingSheet_(q, true); });
    reference_('items', ITEMS.map(function (r) { return [r[0], r[1], r[2], asText_(r[3]), r[4]]; }),
      [50, 280, 140, 150, 440]);
    reference_('rubric', rubric_(), [170, 700]);
    rootFolder_();
    const msg = 'Listo: hojas Exams, ' + QUESTIONS.map(function (q) { return LABELS[q]; }).join(', ') +
      ', Items y Rubric, y la carpeta «' + ROOT_FOLDER + '» en tu Drive.' +
      (hasKey_() ? '' : ' OJO: esta copia no tiene los niveles de tono.') +
      ' Ahora implementá la aplicación web.';
    Logger.log(msg);
    return msg;
  });
}

function rubric_() {
  return [
    ['Reading', 'The «Reading» tab has a row for each student. Press ▶ Listen and tick the box of each group of words ' +
      'in bold said with the intonation of its pattern: the Score is the number of ticks, 0 to ' + TOTAL + '. The header ' +
      'of each column has the words, their pattern, their pitch levels and what to listen for (also on the «Items» tab). ' +
      'If none is right, type 0 in the Score.'],
    ['Exams', 'The score and the percentage appear by themselves. “—”: the reading was not recorded. Blank: it is not ' +
      'scored yet.'],
    ['Total', TOTAL + ' points, ' + WEIGHT + ' % of the course. Percentage = points × ' + WEIGHT + ' ÷ ' + TOTAL +
      ', rounded to two decimals.'],
  ];
}

/* True when this copy has the pitch levels of every item (the teacher's copy). */
function hasKey_() {
  return ITEMS.every(function (r) { return r[3] !== ''; });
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

/* ✂ */

/* ─── requests ─── */

function start_(d) {
  const who = person_(d);
  const sheet = examsSheet_();
  if (findRow_(sheet, EX.attempt, who.attempt)) return { ok: true, duplicate: true };
  addExam_(sheet, who, d.startedAt, d.demo ? 'demo' : 'started');
  return { ok: true };
}

function finish_(d) {
  const who = person_(d);
  const sheet = examsSheet_();
  const row = findRow_(sheet, EX.attempt, who.attempt) || addExam_(sheet, who, d.finishedAt, 'started');
  const status = sheet.getRange(row, EX.status);
  status.setValue(String(status.getValue()).indexOf('demo') === 0 ? 'demo · finished' : 'finished');
  sheet.getRange(row, EX.finished).setValue(date_(d.finishedAt));
  sheet.getRange(row, EX.left).setValue(Number(d.leftPage) || 0);
  sheet.getRange(row, EX.restarts).setValue(Number(d.resumed) || 0);
  return { ok: true };
}

/* A row of «Exams»: the score comes from the «Reading» tab; then the percentage. */
function addExam_(sheet, who, when, status) {
  const row = [date_(when), text_(who.student), text_(who.group), status];
  while (row.length < EX.folder - 1) row.push('');
  sheet.appendRow(row.concat([studentFolder_(who).getUrl(), who.attempt]));
  const r = sheet.getLastRow();
  const tab = "'" + LABELS[QUESTIONS[0]] + "'!";
  const score = col_(EX.score) + r;
  sheet.getRange(r, EX.score, 1, 2).setFormulas([[
    '=IFERROR(INDEX(' + tab + col_(RD.score) + ':' + col_(RD.score) + ',MATCH($' + col_(EX.attempt) + r + ',' + tab +
      col_(RD.attempt) + ':' + col_(RD.attempt) + ',0)),"—")',
    '=IF(ISNUMBER(' + score + '),ROUND(' + score + '*' + WEIGHT + '/' + TOTAL + ',2),"")',
  ]]);
  return r;
}

/* «Exams» with this exam's columns. One from an exam with other columns (the one with three
   readings) keeps its rows: it is renamed «Exams (old)», and a new one is made. */
function examsSheet_() {
  return current_(sheet_('exams'), SHEETS.exams.headers, function () { return sheet_('exams'); });
}

/* The same sheet when its headers are these (or it has no rows yet: then they are written);
   otherwise it is renamed «… (old)» and `make` makes a new one. */
function current_(sheet, headers, make) {
  const width = Math.max(sheet.getLastColumn(), headers.length);
  const first = function (h) { return String(h).split('\n')[0]; };
  const now = sheet.getRange(1, 1, 1, width).getValues()[0].map(first);
  if (now.join('|') === headers.map(first).concat(Array(width - headers.length).fill('')).join('|')) return sheet;
  if (sheet.getLastRow() < 2) {
    sheet.getRange(1, 1, 1, width).clearContent();
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]).setFontWeight('bold');
    return sheet;
  }
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let name = sheet.getName() + ' (old)';
  for (let n = 2; ss.getSheetByName(name); n++) name = sheet.getName() + ' (old ' + n + ')';
  sheet.setName(name);
  return make();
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
  const sheet = withLock_(function () { return readingSheet_(d.qid); });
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
    /* A box for each group of words in bold; the Score counts the ticked ones (blank until the first tick). */
    sheet.getRange(r, RD.first, 1, MAX[d.qid]).insertCheckboxes();
    const boxes = col_(RD.first) + r + ':' + col_(RD.first + MAX[d.qid] - 1) + r;
    sheet.getRange(r, RD.score).setFormula('=IF(COUNTIF(' + boxes + ',TRUE)=0,"",COUNTIF(' + boxes + ',TRUE))');
    /* The start may not have arrived: the student still gets a row in «Exams». */
    const exams = examsSheet_();
    if (!findRow_(exams, EX.attempt, who.attempt)) addExam_(exams, who, d.recordedAt, 'started');
  });
  return { ok: true, url: url, id: file.getId() };
}

/* The reading's tab. Its headers (each group of words in bold, its pattern and, in the teacher's
   copy, its pitch levels and what to listen for) are written when it is made and each time setup
   runs; one with other words keeps its rows and becomes «Reading (old)». */
function readingSheet_(qid, refresh) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const headers = readingHeaders_();
  let sheet = ss.getSheetByName(LABELS[qid]);
  if (sheet && !refresh) return current_(sheet, headers, function () { return readingSheet_(qid, true); });
  if (sheet) sheet = current_(sheet, headers, function () { return null; });
  if (!sheet) sheet = ss.insertSheet(LABELS[qid]);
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

function readingHeaders_() {
  return ['Student', 'Group', 'Recording', 'Seconds'].concat(ITEMS.map(function (r) {
    return r[0] + '. ' + r[1] + '\n' + r[2] + (r[3] ? '\n' + r[3] : '') + (r[4] ? '\n' + r[4] : '');
  }), ['Score (of ' + TOTAL + ')', 'Comments', 'Recorded', 'Attempt']);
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

/* The Items and Rubric tabs are rewritten each time setup runs. */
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

/* A column's letter: 1 → A, 33 → AG. */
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

/* Pitch levels stay text: the sheet would read numbers joined by hyphens as a date. */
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
