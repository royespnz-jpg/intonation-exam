/* ── Intonation Exam · parte 3 de 6 ── */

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

/* ── fin de la parte 3 de 6 ── */
