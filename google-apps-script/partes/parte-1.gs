/* ── Intonation Exam · parte 1 de 6 ── */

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

/* ── fin de la parte 1 de 6 ── */
