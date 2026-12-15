/* ── Intonation Exam · parte 4 de 6 ── */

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

/* ── fin de la parte 4 de 6 ── */
