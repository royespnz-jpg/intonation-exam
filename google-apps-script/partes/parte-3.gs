/* ── Intonation Exam · parte 3 de 6 ── */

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

/* ── fin de la parte 3 de 6 ── */
