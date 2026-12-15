// The teacher's Google Apps Script web app (google-apps-script/Code.gs), the
// URL that ends in /exec. A link with ?s=<url> (from the Teacher page) also
// sets it for the students who open it.
export const SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbxAaFO44oROQkTGkLYr6KRiLx3wrDJfn-u7antfqTnSOr0cC8Pmal8Q0aOpzw3vGqDA/exec';

// A browser that saved one of these (from the Teacher page or a ?s= link)
// uses SCRIPT_URL instead: earlier deployments of this exam's script.
export const RETIRED_URLS = [];

// The code that opens the teacher pages (set-up, the text and what is graded,
// and the preview). It keeps students out of them during the exam; it is not a
// password: anyone who reads the page's code can find it.
export const TEACHER_CODE = '1234';

// The oldest google-apps-script/Code.gs this page works with (its doGet says
// which one is deployed). 2: one text with 25 words in bold, the «Reading» and
// «Items» tabs.
export const SCRIPT_VERSION = 2;

// What the teacher's script calls itself (its doGet says it): the page uses it
// to tell this exam's script from the practice's or another exam's, which
// live on the same site (and would otherwise get these recordings).
export const SCRIPT_APP = 'Intonation Exam';
