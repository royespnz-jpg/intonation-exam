/* ── Intonation Exam · parte 1 de 6 ── */

/*
 * ── Intonation Exam · Google Apps Script ──
 *
 * Recibe las grabaciones del examen (un texto leído en voz alta) y las guarda
 * en tu Google Drive y en esta planilla. La hoja «Reading» tiene una fila por
 * estudiante: ▶ Listen y una casilla por cada palabra en negrita (25: cinco de
 * entonación, de connected speech, de acento, de vocales y de consonantes).
 * Marcá las que dijo bien y la nota se suma sola. La hoja Exams junta la nota
 * y el porcentaje del curso.
 *
 * Lo que hay que escuchar en cada palabra (los niveles de tono, el sonido, la
 * sílaba acentuada) solo está en tu copia del script (en los encabezados de
 * «Reading» y en la hoja «Items»), nunca en la página ni en el repositorio:
 * pegá la copia que te mandaron, no la del repositorio.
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
/* The exam, as the page shows it, and every word or phrase in bold with what it is graded on;
   what to listen for only in the teacher’s copy. Made from js/format.js: npm run gs. */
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
  [1,"There must be another way","Intonation","",""],
  [2,"told","Vowels","",""],
  [3,"discouraged","Stress","",""],
  [4,"listening and","Connected speech","",""],
  [5,"track","Vowels","",""],
  [6,"imitate","Stress","",""],
  [7,"mimic","Vowels","",""],
  [8,"rhythm","Consonants","",""],
  [9,"musicality","Stress","",""],
  [10,"kept falling","Connected speech","",""],
  [11,"want to","Connected speech","",""],
  [12,"copy","Vowels","",""],
  [13,"voice","Consonants","",""],
  [14,"speak","Vowels","",""],
  [15,"German","Consonants","",""],
  [16,"practiced","Consonants","",""],
  [17,"lots of","Connected speech","",""],
  [18,"figured it out","Connected speech","",""],
  [19,"three things","Consonants","",""],
  [20,"the audio, the printed text, and a pencil","Intonation","",""],
  [21,"To learn words","Intonation","",""],
  [22,"International","Stress","",""],
  [23,"For intonation patterns...nothing.","Intonation","",""],
  [24,"accessible","Stress","",""],
  [25,"Ready?","Intonation","",""],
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
    headers: ['Item', 'Words in bold', 'Graded on', 'Pitch levels', 'What to listen for'],
  },
  rubric: {
    name: 'Rubric',
    headers: ['Part', 'How to score'],
  },
};
/* Columns of «Exams», and of «Reading»: a box for each word in bold, then the Score. */
const EX = { status: 4, score: 5, pct: 6, finished: 7, left: 8, restarts: 9, folder: 10, attempt: 11 };
const RD = { recording: 3, seconds: 4, first: 5, score: 5 + TOTAL, comments: 6 + TOTAL, recorded: 7 + TOTAL, attempt: 8 + TOTAL };

/* ── fin de la parte 1 de 6 ── */
