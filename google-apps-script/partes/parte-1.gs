/* ── Intonation Exam · parte 1 de 6 ── */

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

/* ── fin de la parte 1 de 6 ── */
