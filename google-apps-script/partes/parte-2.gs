/* ── Intonation Exam · parte 2 de 6 ── */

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
      (hasKey_() ? '' : ' OJO: esta copia no tiene lo que hay que escuchar en cada palabra.') +
      ' Ahora implementá la aplicación web.';
    Logger.log(msg);
    return msg;
  });
}

function rubric_() {
  return [
    ['Reading', 'The «Reading» tab has a row for each student. Press ▶ Listen and tick the box of each word or phrase ' +
      'in bold said well: the Score is the number of ticks, 0 to ' + TOTAL + '. The header of each column has the ' +
      'words, what they are graded on (intonation, connected speech, stress, vowels or consonants) and what to listen ' +
      'for (also on the «Items» tab). If none is right, type 0 in the Score.'],
    ['Exams', 'The score and the percentage appear by themselves. “—”: the reading was not recorded. Blank: it is not ' +
      'scored yet.'],
    ['Total', TOTAL + ' points, ' + WEIGHT + ' % of the course. Percentage = points × ' + WEIGHT + ' ÷ ' + TOTAL +
      ', rounded to two decimals.'],
  ];
}

/* True when this copy has what to listen for in every item (the teacher's copy). */
function hasKey_() {
  return ITEMS.every(function (r) { return r[4] !== ''; });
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

/* ── fin de la parte 2 de 6 ── */
