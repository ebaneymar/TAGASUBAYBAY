import { VERSION, READING_SIZES, readingSize, uid, wordsOf, linesOf, readingQueue, markNextWord, undoLastWord, readingTasks, wordResultLabel, readingDisplay, escape as e, fmtTime, nonReading, statusText, metrics, previousComparable, comparable, comprehension, addWordError, csv, validateBackup } from './core.js';
import { buildStudentReport, downloadContent } from './reports.js';
import { initialData, ENGLISH_LINE_LESSON } from './data.js';

const qaMode = new URL(location.href).searchParams.has('qa');
const KEY = 'tagasubaybay.reading.v1' + (qaMode ? '.qa' : '');
const root = document.querySelector('#app');
const modal = document.querySelector('#modal');
const native = window.tagasubaybay;
const AVATARS = { owl: '🦉', fox: '🦊', rabbit: '🐰', cat: '🐱', turtle: '🐢' };
const ICONS = {
  home: '<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1Z"/>',
  users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2m20 0v-2a4 4 0 0 0-3-3.87M16 3a4 4 0 0 1 0 8"/><circle cx="9" cy="7" r="4"/>',
  book: '<path d="M12 7C8 4 4 4 2 5v15c3-1 6-1 10 2 4-3 7-3 10-2V5c-2-1-6-1-10 2Zm0 0v15"/>',
  chart: '<path d="M3 3v18h18M7 14l4-4 4 3 6-8"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  settings: '<path d="M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z"/><path d="m9 3-1 3-3 1-2 3 2 2-1 3 2 3 3-1 3 3 3-2 3 1 2-3-1-3 2-2-2-3-3-1-1-3Z"/>',
  play: '<path d="m8 4 12 8-12 8Z"/>',
  pause: '<path d="M7 4h3v16H7Zm7 0h3v16h-3Z"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  close: '<path d="m6 6 12 12M6 18 18 6"/>',
  edit: '<path d="m15 4 5 5M4 20l5-1L21 7a2 2 0 0 0-5-5L4 14Z"/>',
  undo: '<path d="M3 10h11a6 6 0 0 1 0 12M3 10l5-5M3 10l5 5"/>',
  download: '<path d="M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5"/>',
  upload: '<path d="M12 16V4m-5 5 5-5 5 5M4 16v5h16v-5"/>',
  screen: '<rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8m-4-4v4"/>',
  volume: '<path d="m11 5-6 4H2v6h3l6 4Zm4 3a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/>',
  shield: '<path d="m12 2 9 4v6c0 6-9 10-9 10S3 18 3 12V6Z"/><path d="m8 12 3 3 5-6"/>',
  spark: '<path d="m12 3 2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5Z"/>',
  flag: '<path d="M5 21V3m0 1c5-3 9 3 14 0v10c-5 3-9-3-14 0"/>',
  save: '<path d="M4 3h13l4 4v14H3V3Zm3 0v6h10V3M7 21v-8h10v8"/>',
  mic: '<rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 10v2a7 7 0 0 0 14 0v-2M12 19v3m-4 0h8"/>',
  refresh: '<path d="M20 7a9 9 0 1 0 1 9M20 2v6h-6"/>',
  search: '<circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  print: '<path d="M6 8V2h12v6M6 17H2V9h20v8h-4M6 14h12v8H6Z"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6m0-10v1"/>',
  leaf: '<path d="M20 3C6 2 1 8 5 15s15 3 15-12ZM4 21l10-11"/>'
};
const icon = name => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ICONS.book}</svg>`;
const btn = (label, action, cls = '', extra = '') => `<button type="button" class="btn ${cls}" data-action="${action}" ${extra}>${label}</button>`;
const avatar = (s, extra = '') => `<span class="avatar ${e(s?.avatar || 'owl')} ${extra}" aria-hidden="true">${AVATARS[s?.avatar] || AVATARS.owl}</span>`;
const pill = (label, color = '') => `<span class="pill ${color}">${e(label)}</span>`;
const number = (x, digits = 0) => x == null || !Number.isFinite(x) ? '—' : x.toFixed(digits);
const dateLabel = value => new Intl.DateTimeFormat('en-PH', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'Asia/Manila' }).format(new Date(value));
const timeLabel = value => new Intl.DateTimeFormat('en-PH', { hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Manila' }).format(new Date(value));
const languageOptions = selected => ['Filipino', 'English'].map(x => `<option${x === selected ? ' selected' : ''}>${x}</option>`).join('');
const empty = (title, text, action = '') => `<div class="empty">${icon('book')}<h3>${e(title)}</h3><p>${e(text)}</p>${action}</div>`;
const stat = (value, label, sub, name, color = '') => `<div class="stat"><span class="stat-icon ${color}">${icon(name)}</span><div><strong>${value}</strong><label>${e(label)}</label><small>${e(sub)}</small></div></div>`;
const activeClass = () => db.classes.find(c => c.id === db.settings.classId) || db.classes[0];
const allStudents = () => db.classes.flatMap(c => c.students.map(s => ({ ...s, classId: c.id, className: c.name })));
const studentById = id => allStudents().find(s => s.id === id);
let db, renderedScreen = '', view = 'home', studentId = null, profileLanguage = 'Filipino', search = '', lessonLanguage = '', lessonLevel = '', reportLanguage = 'Filipino', reportMode = '', reportLesson = '', reportPeriod = '', reportStudent = '';
let clockAnchor = null, timerId, toastId, audioURL, mediaRecorder, recordedChunks = [], recordingStream, audioLessonId, profileLesson = '';
let wordTool = 'error', errorType = 'misread', undoStack = [], sessionIds = [], installPrompt, swRegistration, saveChain = Promise.resolve(), updateState = null, audioDB, applyingWebUpdate = false;
let desktopUpdateInProgress = false, restarting = false;
const channel = typeof BroadcastChannel === 'function' ? new BroadcastChannel('tagasubaybay-projector-v1' + (qaMode ? '-qa' : '')) : null;
const controllerId = uid();
const projectorOwner = new URL(location.href).searchParams.get('owner');
let projectedTurn, projectedController = '', receivedAt = 0;
const isProjector = new URL(location.href).searchParams.has('projector');

function toast(message) {
  const el = document.querySelector('#toast'); el.textContent = message; el.classList.add('visible');
  clearTimeout(toastId); toastId = setTimeout(() => el.classList.remove('visible'), 4200);
}
function currentMs() { return db?.active ? (db.active.attempt.elapsedMs || 0) + (clockAnchor == null ? 0 : performance.now() - clockAnchor) : 0; }
function snapshot() {
  const value = structuredClone(db);
  if (value.active) { value.active.attempt.elapsedMs = currentMs(); value.active.interrupted = true; }
  value.appVersion = VERSION; return value;
}
function persist() {
  const value = snapshot();
  if (native) {
    saveChain = saveChain.then(() => native.saveData(value)).then(() => { saved(); return true; }).catch(() => { saveFailed(); return false; });
    return saveChain;
  } else {
    try { localStorage.setItem(KEY, JSON.stringify(value)); saved(); return true; } catch { saveFailed(); return false; }
  }
}
function saved() { const el = document.querySelector('#saveLabel'); if (el) el.textContent = 'Naka-save sa device'; }
function saveFailed() { const el = document.querySelector('#saveLabel'); if (el) el.textContent = 'Hindi na-save'; toast('Hindi ma-save ang pagbabago. Gumawa ng backup bago isara ang app.'); }
function pauseClock() {
  if (!db.active || clockAnchor == null) return;
  db.active.attempt.elapsedMs = currentMs(); clockAnchor = null; persist(); broadcast();
}
function startClock() {
  const a = db.active?.attempt;
  if (!a || db.active.stage !== 'reading' || clockAnchor != null) return;
  if (a.limitSeconds && a.elapsedMs >= a.limitSeconds * 1000) return toast('Naabot na ang itinakdang oras. Itala ang huling salitang nabasa.');
  a.started = true; db.active.interrupted = false; clockAnchor = performance.now(); persist(); render();
}
function showModal(title, content, actions = '') {
  modal.innerHTML = `<div class="dialog-head"><h2>${e(title)}</h2>${btn(icon('close'), 'close-modal', 'icon', 'aria-label="Isara"')}</div>${content}${actions}`;
  if (!modal.open) modal.showModal();
}
function nav(next) {
  if (db.active) {
    pauseClock();
    stopAudio();
    db.pausedSessions.unshift(db.active);
    db.active = null;
    persist();
  }
  view = next; search = ''; render();
}
function resumeSession(id) {
  if (restarting || db.active) return;
  const index = id ? db.pausedSessions.findIndex(session => session.attempt.id === id) : 0;
  const session = db.pausedSessions[index];
  if (!session) return;
  db.pausedSessions.splice(index, 1);
  db.active = session;
  db.settings.classId = session.attempt.classId;
  clockAnchor = null; undoStack = []; wordTool = 'error';
  modal.close(); view = session.stage; persist(); render();
  if (view === 'reading' && Array.isArray(session.attempt.wordMarks)) enterPresentation();
}
function heading(title, subtitle = '', action = '') {
  return `<div class="page-head"><div><h1>${e(title)}</h1>${subtitle ? `<p class="subhead">${e(subtitle)}</p>` : ''}</div>${action}</div>`;
}
function layout(content) {
  document.body.classList.toggle('reduce-motion', Boolean(db.settings.reducedMotion));
  if (view === 'reading') {
    const scored = Array.isArray(db.active?.attempt.wordMarks);
    root.innerHTML = `<div class="shell simple-shell focus-shell">${scored ? '' : readingNav('passage', readingSize(db.settings, 'passage'))}<main class="${scored ? '' : 'app-content'}">${content}</main></div>`;
    return;
  }
  if (view === 'home') {
    root.innerHTML = `<div class="shell simple-shell"><main class="launch-page">${content}</main></div>`;
    return;
  }
  const tabs = [['home','Home','home'],['lessons','Reading','book'],['learners','Students','users'],['reports','Progress','chart'],['settings','Settings','settings']];
  const section = view === 'profile' ? 'learners' : view;
  const header = `<header class="app-bar school-header">
    <a href="#" class="brand school-brand" data-action="nav" data-view="home" aria-label="TAGASUBAYBAY Home">
      <img src="./assets/book-crest.webp" alt=""><span class="brand-name">TAGASUBAYBAY</span><span class="brand-ribbon">English &amp; Filipino Reading Tracker</span>
    </a>
    <nav aria-label="Main menu">${tabs.map(([key, label, symbol]) =>
      btn(`${icon(symbol)} <span>${label}</span>`, 'nav', 'school-tab', `data-view="${key}"${section === key ? ' aria-current="page"' : ''}`)
    ).join('')}</nav>
  </header>`;
  root.innerHTML = `<div class="shell simple-shell school-shell">${header}<main class="app-content school-panel">${content}</main></div>`;
}
function render() {
  if (isProjector) return;
  const focus = document.activeElement?.id, caret = document.activeElement?.selectionStart;
  const screen = `${view}:${['reading', 'review'].includes(view) ? db.active?.attempt.id : ''}`;
  const openPanels = screen === renderedScreen ? [...root.querySelectorAll('details[open][id]')].map(d => d.id) : [];
  const pages = { home: dashboard, learners: learnersPage, lessons: lessonsPage, reports: reportsPage, settings: settingsPage, profile: profilePage, reading: readingPage, review: reviewPage, summary: summaryPage };
  if (view !== 'reading' && document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
  layout((pages[view] || dashboard)());
  renderedScreen = screen;
  for (const id of openPanels) { const panel = document.getElementById(id); if (panel) panel.open = true; }
  if (focus) {
    const el = document.getElementById(focus);
    if (el) {
      el.focus({ preventScroll: true });
      if (typeof caret === 'number' && typeof el.setSelectionRange === 'function' && ['text', 'search'].includes(el.type)) el.setSelectionRange(caret, caret);
    }
  }
  if (view === 'reading') { updateClock(); keepCurrentWordVisible(); }
  broadcast();
}
function resumeBanner() {
  const session = db.pausedSessions[0];
  if (!session) return '';
  return `<div class="resume-banner"><span>${icon('clock')} Saved reading · <strong>${e(session.attempt.studentName)}</strong> · ${e(session.attempt.lessonTitle)}</span>${btn('Continue reading', 'resume', 'small soft')}</div>`;
}
function dashboard() {
  const c = activeClass(), paused = db.pausedSessions;
  return `<section class="launch-card">
    <div class="launch-brand"><img class="launch-logo" src="./assets/book-crest.webp" alt="">
      <h1>TAGASUBAYBAY</h1><p class="launch-description">English &amp; Filipino Reading Tracker</p></div>
    <p class="launch-class"><span>${e(c?.name || db.school || 'My class')}</span></p>
    ${paused.length ? `<div class="saved-reading">${paused.length === 1
      ? `<p>Saved reading · <strong>${e(paused[0].attempt.studentName)}</strong> · ${e(paused[0].attempt.lessonTitle)}</p>`
      : `<label for="pausedSession">Saved readings</label><select id="pausedSession">${paused.map(s => `<option value="${e(s.attempt.id)}">${e(s.attempt.studentName)} · ${e(s.attempt.lessonTitle)} · Turn ${s.index + 1} · ${e(dateLabel(s.attempt.date))}</option>`).join('')}</select>`}</div>` : ''}
    <div class="launch-actions">
      ${btn(`${icon('play')} ${paused.length ? 'Continue reading' : 'Start'}`, paused.length ? 'resume' : 'setup', 'primary large')}
      ${btn(`${icon('settings')} Settings`, 'nav', 'large', 'data-view="settings"')}
    </div>
    <div class="launch-secondary">${btn(`${icon('chart')} Student Progress`, 'nav', 'progress-link', 'data-view="learners"')}
      ${paused.length ? btn(`${icon('plus')} Start new reading`, 'setup', 'new-reading-link') : ''}</div>
  </section>`;
}
function learnersPage() {
  const c = activeClass(), students = (c?.students || []).filter(s => s.name.toLowerCase().includes(search.toLowerCase()));
  const records = new Map();
  for (const a of db.attempts) {
    if (a.classId !== c?.id) continue;
    if (!records.has(a.studentId)) records.set(a.studentId, {});
    records.get(a.studentId)[a.language] = a;
  }
  const latest = (a, language) => {
    if (!a) return `<span class="muted">${language} · No record</span>`;
    const errors = metrics(a).errors;
    return `<span>${language} · ${nonReading(a.status) ? e(statusText(a.status)) : `${fmtTime(a.elapsedMs)} · ${errors} ${errors === 1 ? 'error' : 'errors'}`}</span>`;
  };
  return `${heading('Student Progress', '', btn('Class reports', 'nav', 'small', 'data-view="reports"'))}${resumeBanner()}
    <div class="toolbar"><input type="search" id="learnerSearch" class="search" placeholder="Find a student" aria-label="Find a student" value="${e(search)}">
    <select id="classSelect" aria-label="Class">${db.classes.map(x => `<option value="${e(x.id)}"${x.id === c?.id ? ' selected' : ''}>${e(x.name)}</option>`).join('')}</select>
    ${btn('Add students', 'edit-class', '', `data-id="${e(c?.id || '')}"`)}${btn('New class', 'edit-class')}</div>
    <section class="card roster-list">${students.length ? students.map(s => {
      const recent = records.get(s.id) || {};
      return `<div class="list-row">${avatar(s)}<div class="grow"><strong>${e(s.name)}</strong><div class="roster-scores">${latest(recent.Filipino, 'Filipino')}${latest(recent.English, 'English')}</div></div>
        ${btn('Progress', 'profile', 'small', `data-id="${e(s.id)}" aria-label="Progress for ${e(s.name)}"`)}</div>`;
    }).join('') : empty('No students found', 'Add students or change the search.')}</section>`;
}
function lessonCard(l) {
  return `<article class="lesson"><div class="lesson-visual ${e(l.color || 'mint')}"><span class="lesson-type">${e(l.language)} · ${e(l.level)}</span>${icon(l.level === 'Kuwento' ? 'book' : 'spark')}</div><div class="lesson-body"><h3>${e(l.title)}</h3><p>${wordsOf(l.text).length} ${l.level === 'Pantig' ? 'items' : 'salita'} · ${l.questions.length} tanong</p><p>${e(l.skill || 'Reading practice')}</p><div class="row">${btn(`${icon('play')} Gamitin`, 'setup', 'soft small', `data-lesson="${e(l.id)}"`)}${btn(icon('edit'), 'edit-lesson', 'small icon', `data-id="${e(l.id)}" aria-label="I-edit ang ${e(l.title)}"`)}</div></div></article>`;
}
function lessonsPage() {
  const lessons = db.lessons.filter(l => (!lessonLanguage || l.language === lessonLanguage) && (!lessonLevel || l.level === lessonLevel) && (!search || (l.title + ' ' + l.text).toLowerCase().includes(search.toLowerCase())));
  return `${heading('Mga Babasahin', 'Mga salita, pangungusap, at kuwentong akma sa iyong klase.', btn(`${icon('plus')} Bagong Babasahin`, 'edit-lesson', 'primary'))}<div class="toolbar"><input type="search" class="search" id="lessonSearch" value="${e(search)}" placeholder="Hanapin ang kuwento o salita…" aria-label="Hanapin ang babasahin"><select id="lessonLanguage" aria-label="Wika"><option value="">Lahat ng wika</option>${languageOptions(lessonLanguage)}</select><select id="lessonLevel" aria-label="Uri ng babasahin"><option value="">Lahat ng uri</option>${['Pantig', 'Salita', 'Pangungusap', 'Kuwento'].map(x => `<option${x === lessonLevel ? ' selected' : ''}>${x}</option>`).join('')}</select></div><div class="lesson-grid">${lessons.map(lessonCard).join('')}</div>${lessons.length ? '' : empty('Walang babasahing nakita', 'Subukan ang ibang filter o magdagdag ng sariling babasahin.')}
  <div class="note section-gap">${icon('info')} Ang mga kasamang kuwento ay para sa practice. Para sa assessment, idagdag ang passage at questions mula sa iyong ginagamit na tool at itala ang tool/version. Walang awtomatikong opisyal na CRLA classification.</div>`;
}
function turnHistory(attempts) {
  if (!attempts.length) return '<p class="muted">No reading turns recorded yet.</p>';
  return `<div class="turn-history">${attempts.slice(0, 100).map(a => {
    const m = metrics(a), line = a.pairing === 'lines';
    return `<div class="history-row"><div class="grow"><strong>${e(a.studentName)}</strong><small>${dateLabel(a.date)} · ${e(a.lessonTitle)} · ${a.mode === 'practice' ? 'Practice' : 'Assessment'}</small>
      ${line ? `<p class="history-line">${e(a.text)}</p>` : ''}</div>
      <div class="history-score">${nonReading(a.status) ? e(statusText(a.status)) : `${fmtTime(a.elapsedMs)} · ${m.correct} correct · ${m.errors} ${m.errors === 1 ? 'error' : 'errors'}<small>${m.accuracy == null ? '—' : number(m.accuracy) + '% accuracy'}${a.status === 'unfinished' ? ' · Unfinished' : ''}</small>`}</div>
      ${btn('Details', 'attempt-details', 'small', `data-id="${e(a.id)}"`)}</div>`;
  }).join('')}</div>${attempts.length > 100 ? '<p class="small muted">Showing the latest 100 turns. Downloads include all turns.</p>' : ''}`;
}

function taskCard(task, showName = false) {
  if (!task) return '';
  const student = studentById(task.studentId);
  if (!student) return '';
  const list = task.words.slice(0, 30);
  return `<section class="card task-card"><div class="card-head"><div><h2>${showName ? e(student.name) + ' · ' : ''}Missed-word practice</h2><p class="muted small">${e(task.language)} · ${task.words.length} ${task.words.length === 1 ? 'word' : 'words'} to practice</p></div>
    ${btn('Practice missed words', 'start-word-task', 'soft', `data-student="${e(student.id)}" data-language="${e(task.language)}"`)}</div>
    <p class="task-words">${list.map(e).join(' · ')}${task.words.length > list.length ? ` · +${task.words.length - list.length} more` : ''}</p></section>`;
}

function startWordTask(id, language) {
  if (restarting || db.active) return;
  const student = studentById(id), task = readingTasks(db.attempts.filter(a => a.studentId === id && a.language === language))[0];
  if (!task || !student) return toast('All assigned words have been practiced.');
  const lesson = { id: 'practice-words-' + id + '-' + language, title: 'Missed-word practice', language, level: 'Salita', text: task.words.slice(0, 30).join(' '), questions: [] };
  const queue = readingQueue([student], lesson, student.classId, 'whole');
  startReadingQueue(queue, { pairing: 'whole', scoring: 'words', mode: 'practice', period: 'Monitoring', limitSeconds: 0, toolVersion: '', taskPractice: true }, student.classId);
}

function profilePage() {
  const student = studentById(studentId);
  if (!student) return learnersPage();
  const attempts = db.attempts.filter(a => a.studentId === studentId && a.language === profileLanguage).sort((a,b) => new Date(a.date) - new Date(b.date));
  const reads = attempts.filter(a => !nonReading(a.status)), last = reads.at(-1), m = last && metrics(last);
  const byPassage = [...new Map(reads.map(a => [JSON.stringify([a.text.normalize('NFC'), a.mode, a.level, a.toolVersion || '', Number(a.limitSeconds) || 0, Boolean(a.assisted), readingDisplay(a)]), a])).values()];
  const selected = byPassage.find(a => a.id === profileLesson) || last;
  const series = selected ? reads.filter(a => comparable(a, selected)).slice(-12) : [];
  return `${heading(student.name, student.className, btn('Back to students', 'nav', 'small', 'data-view="learners"'))}
    <div class="profile-tools"><div class="tabs" role="group" aria-label="Progress language">${['Filipino', 'English'].map(lang => `<button data-action="profile-language" data-language="${lang}" class="${lang === profileLanguage ? 'active' : ''}" aria-pressed="${lang === profileLanguage}">${lang}</button>`).join('')}</div>
    ${btn(`${icon('download')} Download report`, 'student-report', 'soft', `data-student="${e(student.id)}"`)}</div>
    <div class="profile-summary"><div><span>Reading turns</span><strong>${reads.length}</strong></div><div><span>Last reading time</span><strong>${last ? fmtTime(last.elapsedMs) : '—'}</strong></div>
      <div><span>Last correct</span><strong>${m ? `${m.correct} / ${m.attempted}` : '—'}</strong></div><div><span>Last accuracy</span><strong>${m?.accuracy == null ? '—' : number(m.accuracy) + '%'}</strong></div></div>
    ${taskCard(readingTasks(attempts)[0])}
    <section class="card"><div class="card-head"><h2>Reading history</h2></div>${turnHistory(attempts.slice().reverse())}</section>
    <details class="card more-panel section-gap" id="learnerTrends"><summary>Reading rate over time</summary>
      ${byPassage.length ? `<div class="field"><label for="profilePassage">Compare turns with the same text and conditions</label><select id="profilePassage">${byPassage.map(a => `<option value="${e(a.id)}"${a.id === selected.id ? ' selected' : ''}>${e(a.lessonTitle)} · ${a.mode === 'practice' ? 'Practice' : 'Assessment'}${a.pairing === 'lines' ? ' · ' + e(a.text.slice(0, 55)) : ''} · ${readingDisplay(a)} · ${a.limitSeconds ? a.limitSeconds + 's' : 'unlimited'}${a.assisted ? ' · assisted' : ''}</option>`).join('')}</select></div>${chart(series)}` : '<p class="muted">Save a reading turn to start the chart.</p>'}
      <div class="badge-grid">${badgeCards(attempts)}</div>
    </details>
    <div class="row section-gap">${btn('Start another reading', 'setup', 'soft', `data-student="${e(student.id)}" data-language="${profileLanguage}"`)}${btn('Edit student', 'edit-student', '', `data-id="${e(student.id)}"`)}</div>`;
}
function chart(attempts) {
  const points = attempts.map(a => ({ a, m: metrics(a) })).filter(x => x.m.wcpm != null);
  if (!points.length) return empty('Wala pang reading rate', 'Mag-save ng timed reading attempt para maitala ang CWPM.');
  const max = Math.max(20, Math.ceil(Math.max(...points.map(x => x.m.wcpm)) / 20) * 20), left = 42, right = 570, top = 18, bottom = 142;
  const x = i => points.length === 1 ? (left + right) / 2 : left + i * (right - left) / (points.length - 1), y = v => bottom - v / max * (bottom - top);
  return `<svg class="chart" viewBox="0 0 600 185" role="img" aria-label="CWPM ng ${points.length} magkatulad na pagbasa"><title>Reading rate sa parehong passage at kondisyon</title>${[0, .5, 1].map(r => `<line x1="${left}" x2="${right}" y1="${y(r * max)}" y2="${y(r * max)}"/><text x="30" y="${y(r * max) + 4}" text-anchor="end">${Math.round(r * max)}</text>`).join('')}<polyline points="${points.map((p, i) => `${x(i)},${y(p.m.wcpm)}`).join(' ')}"/>${points.map((p, i) => `<circle cx="${x(i)}" cy="${y(p.m.wcpm)}" r="5"><title>${dateLabel(p.a.date)}: ${number(p.m.wcpm, 1)} CWPM, ${number(p.m.accuracy)}% tama</title></circle>${i === 0 || i === points.length - 1 || points.length < 6 ? `<text x="${x(i)}" y="169" text-anchor="middle">${new Intl.DateTimeFormat('en-PH', { month: 'short', day: 'numeric', timeZone: 'Asia/Manila' }).format(new Date(p.a.date))}</text>` : ''}`).join('')}</svg>`;
}
function badgeCards(attempts) {
  const reads = attempts.filter(a => !nonReading(a.status));
  const careful = reads.some(a => a.status === 'completed' && metrics(a).accuracy === 100);
  const improved = reads.some(a => { const prev = previousComparable(a, reads); return prev && metrics(a).wcpm > metrics(prev).wcpm && metrics(a).accuracy >= metrics(prev).accuracy; });
  return [[reads.length >= 1, '📖', 'Unang Pagbasa'], [careful, '🌟', 'Maingat na Mambabasa'], [improved, '🌱', 'May Pag-unlad']].map(([earned, symbol, label]) => `<div class="badge" style="opacity:${earned ? 1 : .45}"><span>${symbol}</span>${label}<small class="muted" style="display:block">${earned ? 'Nakamit na' : 'Puwedeng makamit'}</small></div>`).join('');
}
function historyTable(attempts) {
  if (!attempts.length) return empty('Wala pang reading record', 'Ang bawat na-save na pagbasa ay makikita rito.');
  return `<div class="table-wrap"><table><thead><tr><th>Petsa / mag-aaral</th><th>Babasahin / mode</th><th>Oras</th><th>Mali</th><th>Tama sa nabasa</th><th>CWPM</th><th>Nabasa</th><th>Pag-unawa</th><th>Teacher profile</th><th></th></tr></thead><tbody>${attempts.slice(0, 100).map(a => {
    const m = metrics(a), q = comprehension(a);
    return `<tr><td><strong>${e(a.studentName)}</strong><div class="muted small">${dateLabel(a.date)}</div></td><td><strong>${e(a.lessonTitle)}</strong><div class="muted small">${e(a.language)} · ${e(a.mode === 'assessment' ? a.period : 'Practice')}</div>${nonReading(a.status) ? pill(statusText(a.status)) : a.status === 'unfinished' ? pill('Hindi natapos', 'gold') : ''}</td><td class="num">${nonReading(a.status) ? '—' : fmtTime(a.elapsedMs)}</td><td class="num">${m.errors ?? '—'}</td><td class="num">${m.accuracy == null ? '—' : number(m.accuracy) + '%'}</td><td class="num">${number(m.wcpm, 1)}</td><td class="num">${m.attempted}/${m.total}</td><td class="num">${q.asked ? q.correct + '/' + q.asked : '—'}<div class="muted small">${q.total - q.asked ? q.total - q.asked + ' hindi naitanong' : ''}</div></td><td>${e(a.teacherProfile || '—')}</td><td>${btn('Detalye', 'attempt-details', 'small', `data-id="${e(a.id)}"`)}</td></tr>`;
  }).join('')}</tbody></table></div>${attempts.length > 100 ? '<p class="muted small section-gap">Ipinapakita ang pinakahuling 100 tala. Kasama sa CSV ang lahat ng napiling tala.</p>' : ''}`;
}

function reportsPage() {
  const c = activeClass();
  const attempts = db.attempts.filter(a => a.classId === c?.id && a.language === reportLanguage && (!reportMode || a.mode === reportMode) && (!reportLesson || a.lessonId === reportLesson) && (!reportPeriod || a.period === reportPeriod) && (!reportStudent || a.studentId === reportStudent));
  const read = attempts.filter(a => !nonReading(a.status)), assessed = new Set(read.map(a => a.studentId)).size;
  return `${heading('Mga Resulta', 'Mga tala para sa pagtuturo, intervention, at progress monitoring.', `<div class="row">${btn(`${icon('print')} I-print`, 'print')}${btn(`${icon('download')} Export CSV`, 'export-csv', 'primary')}</div>`)}<div class="toolbar"><select id="classSelect" aria-label="Klase">${db.classes.map(x => `<option value="${e(x.id)}"${x.id === c?.id ? ' selected' : ''}>${e(x.name)}</option>`).join('')}</select><select id="reportLanguage" aria-label="Wika ng resulta">${languageOptions(reportLanguage)}</select><select id="reportMode" aria-label="Mode"><option value="">Practice at assessment</option><option value="assessment"${reportMode === 'assessment' ? ' selected' : ''}>Assessment</option><option value="practice"${reportMode === 'practice' ? ' selected' : ''}>Practice</option></select><select id="reportPeriod" aria-label="Assessment period"><option value="">Lahat ng period</option>${['BoSY', 'MoSY', 'EoSY', 'Monitoring'].map(x => `<option${reportPeriod === x ? ' selected' : ''}>${x}</option>`).join('')}</select><select id="reportLesson" aria-label="Babasahin"><option value="">Lahat ng babasahin</option>${db.lessons.filter(l => l.language === reportLanguage).map(l => `<option value="${e(l.id)}"${l.id === reportLesson ? ' selected' : ''}>${e(l.title)}</option>`).join('')}</select><select id="reportStudent" aria-label="Mag-aaral"><option value="">Lahat ng mag-aaral</option>${(c?.students || []).map(s => `<option value="${e(s.id)}"${s.id === reportStudent ? ' selected' : ''}>${e(s.name)}</option>`).join('')}</select></div>
  <div class="stats">${stat(assessed, 'May reading record', 'Sa napiling filters', 'users')}${stat(read.length, 'Reading attempts', reportLanguage, 'book', 'blue')}${stat(attempts.filter(a => a.status === 'unfinished').length, 'Hindi natapos', 'May reading attempt', 'clock', 'gold')}${stat(attempts.filter(a => nonReading(a.status)).length, 'Walang reading attempt', 'Absent / hindi pa nasuri', 'flag', 'peach')}</div><section class="card"><div class="card-head"><div><h2>Class reading record</h2><p>${attempts.length} tala · ${e(reportLanguage)}</p></div>${reportLesson ? btn('Ranking sa parehong passage', 'ranking', 'small') : ''}</div>${historyTable(attempts.slice().reverse())}</section><div class="note section-gap">${icon('info')} CWPM = tamang salitang nabasa ÷ aktuwal na segundo × 60. Ang katumpakan sa nabasa at bahagdan ng buong passage na tama ay magkahiwalay sa detalye. Ihambing ang parehong wika, passage, mode, tulong, at limitasyon ng oras.</div>`;
}
function sizeSetting(mode, label) {
  const {key, min, max, step} = READING_SIZES[mode], size = readingSize(db.settings, mode);
  return `<div class="field size-setting"><label for="${key}">${label}</label><output for="${key}" id="${key}Value">${size} px</output>
    <input type="range" id="${key}" name="${key}" min="${min}" max="${max}" step="${step}" value="${size}"></div>`;
}
function settingsPage() {
  const busy = desktopUpdateInProgress || restarting || updateState?.status === 'checking';
  const ready = native ? ['available', 'downloaded'].includes(updateState?.status) : Boolean(swRegistration?.waiting);
  return `<div class="settings-title">${icon('settings')}<h1>Settings</h1></div>
    <div class="settings-stack">
      <section class="card update-card">
        <div class="settings-emblem" aria-hidden="true">💻</div>
        <div class="card-head"><div><h2>App updates</h2><p>Installed version <strong class="version-number">${e(VERSION)}</strong></p></div>
          ${btn(ready || restarting || desktopUpdateInProgress ? 'Update &amp; restart' : `${icon('refresh')} Check for Updates`, ready ? 'apply-update' : 'check-update', 'primary', busy ? 'disabled' : '')}
        </div>
        <p class="update-status" id="updateStatus" role="status">${e(updateMessage())}</p>
      </section>
      <section class="card classroom-card"><h2><span aria-hidden="true">🏫</span> Classroom</h2><div class="settings-links">
        ${btn('<span aria-hidden="true">👥</span> Classes &amp; students', 'nav', '', 'data-view="learners"')}
        ${btn('<span aria-hidden="true">📖</span> Reading passages', 'nav', '', 'data-view="lessons"')}
        ${btn('<span aria-hidden="true">📊</span> Class reports', 'nav', '', 'data-view="reports"')}
      </div></section>
      <details id="displaySettings" class="card more-panel"><summary><span aria-hidden="true">🖥️</span> School and reading display</summary>
        <form id="settingsForm">
          <div class="field"><label for="schoolName">School</label><input id="schoolName" name="school" value="${e(db.school)}" maxlength="200"></div>
          <div class="field"><label for="teacherName">Teacher</label><input id="teacherName" name="teacher" value="${e(db.teacher)}" maxlength="150"></div>
          ${sizeSetting('passage', 'Passage text size')}${sizeSetting('word', 'Single-word text size')}

          <label class="check-row"><input type="checkbox" name="sound"${db.settings.sound ? ' checked' : ''}> Play a sound after practice</label>
          <label class="check-row"><input type="checkbox" name="reducedMotion"${db.settings.reducedMotion ? ' checked' : ''}> Reduce animation</label>
          <button type="submit" class="btn primary section-gap">Save settings</button>
        </form>
      </details>
      <details id="backupSettings" class="card more-panel"><summary><span aria-hidden="true">🗃️</span> Backup and restore</summary>
        <p>Records stay on this device. Use a backup to move your class, passages, audio, and reading history to another device.</p>
        <div class="row">${btn('Gumawa ng Backup', 'backup')}${btn('Ibalik ang Backup', 'restore')}</div>
      </details>
      <details id="helpSettings" class="card more-panel"><summary><span aria-hidden="true">📘</span> Help and installation</summary>
        <div class="row">${btn('Reading guide', 'help')}${btn('Open learner display', 'projector')}${!native ? btn('Install web app', 'install-app') : ''}</div>
      </details>
    </div>`;
}

function setupLessonOptions(language, selected) {
  return db.lessons.filter(l => l.language === language).map(l =>
    `<option value="${e(l.id)}"${l.id === selected ? ' selected' : ''}>${e(l.title)}</option>`
  ).join('') + '<option value="custom">+ Paste my own text…</option>';
}

function preferredLesson(language, pairing) {
  const lessons = db.lessons.filter(l => l.language === language);
  return lessons.find(l => l.level === (pairing === 'lines' ? 'Pangungusap' : 'Kuwento')) || lessons[0];
}

function refreshSetup() {
  const form = document.getElementById('setupForm');
  if (!form) return;
  const oneLine = form.elements.pairing.value === 'lines', custom = form.elements.lessonId.value === 'custom';
  document.getElementById('customPassage').hidden = !custom;
  form.elements.customText.required = custom;
  form.elements.customTitle.required = custom;
  const c = db.classes.find(c => c.id === form.elements.classId.value);
  const count = form.querySelectorAll('[name=students]:checked').length;
  document.getElementById('rosterSummary').textContent = `${count} ${count === 1 ? 'reader' : 'readers'} · ${c?.name || 'Choose a class'}`;
  const lesson = db.lessons.find(l => l.id === form.elements.lessonId.value);
  const n = linesOf(custom ? form.elements.customText.value : lesson?.text).length;
  document.getElementById('wordGuide').hidden = form.elements.scoring.value === 'text';
  const info = document.getElementById('setupPreview');
  if (!count) info.textContent = 'Select at least one reader.';
  else if (!oneLine) info.textContent = 'Each reader reads the same passage.';
  else if (!n) info.textContent = 'Put one reading line on each row.';
  else {
    const repeat = n > count ? ' Readers take turns again until the last line.' : n < count ? ' Lines repeat so everyone gets a turn.' : '';
    info.textContent = `${n} ${n === 1 ? 'line' : 'lines'} · ${Math.max(n, count)} ${Math.max(n, count) === 1 ? 'turn' : 'turns'}.${repeat}`;
  }
}

function setupDialog(options = {}) {
  if (restarting || db.active) return;
  const c = (options.student && db.classes.find(c => c.students.some(s => s.id === options.student))) || activeClass();
  if (!c) return editClass();
  const pairing = options.student || options.lesson ? 'whole' : 'lines';
  const lesson = db.lessons.find(l => l.id === options.lesson) || preferredLesson(options.language || 'Filipino', pairing);
  const language = lesson?.language || options.language || 'Filipino';
  const practice = options.practice || pairing === 'lines';
  showModal('Start reading', `<form id="setupForm"${options.lesson ? ' data-lesson-chosen="true"' : ''}>
    <fieldset class="pairing-field"><legend>Reading format</legend><div class="pairing-options">
      <label><input type="radio" name="pairing" value="lines"${pairing === 'lines' ? ' checked' : ''}> One line per student</label>
      <label><input type="radio" name="pairing" value="whole"${pairing === 'whole' ? ' checked' : ''}> Whole passage</label>
    </div></fieldset>
    <div class="setup-selects"><div class="field"><label for="setupLanguage">Language</label><select id="setupLanguage">${languageOptions(language)}</select></div>
    <div class="field"><label for="setupLesson">Reading passage</label><select id="setupLesson" name="lessonId">${setupLessonOptions(language, lesson?.id)}</select></div></div>
    <div id="customPassage" hidden><div class="field"><label for="customTitle">Passage title</label><input id="customTitle" name="customTitle" maxlength="200"></div>
      <div class="field"><label for="customText">Reading text</label><textarea id="customText" name="customText" rows="5" maxlength="30000" placeholder="One reading line per row"></textarea></div></div>
    <div class="field"><label for="scoringDisplay">Show on screen</label><select name="scoring" id="scoringDisplay">
      <option value="words"${pairing === 'lines' ? ' selected' : ''}>One word at a time</option>
      <option value="passage"${pairing === 'whole' ? ' selected' : ''}>Full text with the current word highlighted</option>
      <option value="text">Full text with teacher annotation</option></select></div>
    <p id="setupPreview" class="setup-preview" role="status"></p>
    <p class="score-guide" id="wordGuide">Space starts, pauses, or resumes the timer. ← Correct · → Incorrect · ↑ Not read properly</p>
    <details class="setup-details" id="readerSelection"><summary id="rosterSummary">Readers</summary>
      <div class="field"><label for="setupClass">Class</label><select id="setupClass" name="classId">${db.classes.map(x => `<option value="${e(x.id)}"${x.id === c.id ? ' selected' : ''}>${e(x.name)}</option>`).join('')}</select></div>
      <div class="row between"><span class="field-label">Readers in order</span>${btn('Select all', 'select-all-students', 'link small')}</div>
      <div id="setupStudents" class="checklist">${studentChecks(c, options.student)}</div>
      ${!db.classes.some(k => k.students.length) ? btn('Add students', 'edit-class', 'small', `data-id="${e(c.id)}"`) : ''}
    </details>
    <details class="setup-details"><summary>Timer and assessment options</summary>
      <div class="setup-selects"><div class="field"><label for="setupLimit">Timer</label><select id="setupLimit" name="limitSeconds"><option value="0">Unlimited stopwatch</option><option value="60">60 seconds</option><option value="120">120 seconds</option><option value="180">180 seconds</option></select></div>
      <div class="field"><label for="setupMode">Session type</label><select id="setupMode" name="mode"><option value="practice"${practice ? ' selected' : ''}>Practice</option><option value="assessment"${practice ? '' : ' selected'}>Assessment</option></select></div></div>
      <div class="field"><label for="setupPeriod">Assessment period</label><select id="setupPeriod" name="period"${practice ? ' disabled' : ''}><option>Monitoring</option><option>BoSY</option><option>MoSY</option><option>EoSY</option></select></div>
      <div class="field"><label for="setupTool">Tool or version (optional)</label><input id="setupTool" name="toolVersion" maxlength="200"></div>
    </details>
    <div class="dialog-actions">${btn('Cancel', 'close-modal')}<button class="btn primary" type="submit">${icon('play')} Start session</button></div>
  </form>`);
  refreshSetup();
}
function studentChecks(c, selected) { return c.students.map(s => `<label class="check-row"><input type="checkbox" name="students" value="${e(s.id)}"${!selected || selected === s.id ? ' checked' : ''}>${e(s.name)}</label>`).join(''); }
function beginSession(form) {
  if (restarting || db.active) return;
  const fd = new FormData(form), c = db.classes.find(x => x.id === fd.get('classId'));
  const selected = new Set(fd.getAll('students'));
  const students = c?.students.filter(s => selected.has(s.id)) || [];
  if (!students.length) { document.getElementById('readerSelection').open = true; return toast('Select at least one reader.'); }
  const pairing = fd.get('pairing');
  let lesson = db.lessons.find(l => l.id === fd.get('lessonId'));
  if (fd.get('lessonId') === 'custom') {
    const text = fd.get('customText').trim(), title = fd.get('customTitle').trim();
    if (!title || !text) return toast('Add a title and some reading text.');
    lesson = { id: uid(), title, text, language: document.getElementById('setupLanguage').value, level: pairing === 'lines' ? 'Pangungusap' : 'Kuwento', questions: [], color: 'mint', skill: '' };
  }
  if (!lesson) return toast('Choose a reading passage.');
  const queue = readingQueue(students, lesson, c.id, pairing);
  if (!queue.length) return toast('Add at least one reading line.');
  if (fd.get('lessonId') === 'custom') db.lessons.push(lesson);
  startReadingQueue(queue, { pairing, scoring: fd.get('scoring') || 'words', mode: fd.get('mode'), period: fd.get('period') || 'Monitoring', limitSeconds: Number(fd.get('limitSeconds')), toolVersion: fd.get('toolVersion').trim() }, c.id);
}
function startReadingQueue(queue, config, classId) {
  db.settings.classId = classId;
  db.active = { queue, index: 0, stage: 'reading', completedIds: [], config };
  sessionIds = [];
  loadQueueAttempt();
  if (modal.open) modal.close();
  view = 'reading'; persist(); render();
  if (Array.isArray(db.active.attempt.wordMarks)) enterPresentation();
}

function loadQueueAttempt() {
  const active = db.active, entry = active.queue[active.index];
  active.attempt = { ...entry, ...active.config, id: uid(), date: new Date().toISOString(), elapsedMs: 0, errors: [], answers: entry.questions.map(() => null), status: 'unfinished', lastWordIndex: -1, cursor: -1, started: false, assisted: false, notes: '', teacherProfile: '', task1: '', task2: '', expression: '', noWordsRead: false };
  active.stage = 'reading'; undoStack = []; clockAnchor = null; wordTool = 'error';
  if (['words', 'passage'].includes(active.config.scoring)) active.attempt.wordMarks = [];
}
function presentationData(active) {
  const a = active.attempt, words = wordsOf(a.text), position = a.wordMarks.length;
  return { wordMode: true, attemptId: a.id, name: a.studentName, nextName: active.queue[active.index + 1]?.studentName || '',
    fontSize: db.settings.fontSize, wordFontSize: db.settings.wordFontSize,
    passage: a.scoring === 'passage' ? a.text : '', word: words[position] || words.at(-1) || '', position, total: words.length, correct: a.wordMarks.filter(x => x === 'correct').length,
    language: a.language, started: Boolean(a.started), running: clockAnchor != null, elapsedMs: currentMs(), limitSeconds: a.limitSeconds || 0 };
}

function passageMarkup(p) {
  let index = 0;
  return linesOf(p.passage).map(line => '<p>' + wordsOf(line).map(word =>
    index++ === p.position ? `<mark aria-current="true">${e(word)}</mark>` : e(word)
  ).join(' ') + '</p>').join('');
}
function keepCurrentWordVisible() {
  const passage = root.querySelector('.focus-passage');
  const word = passage?.querySelector('mark');
  if (!word) return;
  const box = passage.getBoundingClientRect(), line = word.getBoundingClientRect();
  if (line.top < box.top || line.bottom > box.bottom) passage.scrollTop += line.top - box.top - box.height / 2 + line.height / 2;
}
function readingNav(mode, size, switchLabel) {
  const range = READING_SIZES[mode];
  return `<nav class="focus-nav" aria-label="Reading navigation">
    ${btn(`${icon('home')} Home`, 'nav', 'small', 'data-view="home"')}
    <div class="type-controls" role="group" aria-label="Reading font size">
      ${btn('A−', 'font-down', 'type-button', `id="typeSmaller" aria-label="Decrease reading font size" title="Decrease reading font size" ${size <= range.min ? 'disabled' : ''}`)}
      <span class="type-value"><span>Text size</span> <output id="readingSize" aria-live="polite">${size} px</output></span>
      ${btn('A+', 'font-up', 'type-button', `id="typeLarger" aria-label="Increase reading font size" title="Increase reading font size" ${size >= range.max ? 'disabled' : ''}`)}
    </div>
    ${switchLabel ? btn(switchLabel, 'switch-display', 'link small') : btn('Settings', 'nav', 'link small', 'data-view="settings"')}
  </nav>`;
}
function resizeReading(direction) {
  const attempt = db.active?.attempt;
  if (view !== 'reading' || !attempt) return;
  const mode = Array.isArray(attempt.wordMarks) && attempt.scoring !== 'passage' ? 'word' : 'passage';
  const range = READING_SIZES[mode];
  db.settings[range.key] = Math.max(range.min, Math.min(range.max, readingSize(db.settings, mode) + direction * range.step));
  persist(); render();
}
function focusBoard(p, teacher) {
  const mode = p.passage ? 'passage' : 'word', size = readingSize(p, mode);
  const timerAction = p.running ? 'Pause timer' : p.started ? 'Resume timer' : 'Start timer';
  const timerStatus = p.started ? 'Paused' : 'Ready';
  return `<section class="focus-board" style="--presentation-size:${size}px" aria-label="${p.passage ? 'Passage' : 'Word'} presentation">
    ${teacher ? readingNav(mode, size, p.passage ? 'Show one word' : 'Show passage') : ''}
    <header class="focus-head"><div class="focus-name"><span>Now reading</span><strong>${e(p.name)}</strong></div>
      <div class="focus-next"><span>Up next</span><strong>${e(p.nextName || 'Last reader')}</strong></div>
      <div class="focus-time"><span>Time</span><strong id="timerDisplay">${fmtTime(p.elapsedMs)}</strong></div>
      <div class="focus-count"><span>Correct words</span><strong id="correctTotal">${p.correct}</strong></div>
    </header>
    <div class="focus-middle"><div class="word-position">${p.running ? '' : `<strong>${timerStatus}</strong> · `}Word ${Math.min(p.position + 1, p.total)} of ${p.total}</div>
      ${p.passage ? `<div class="focus-passage" lang="${p.language === 'English' ? 'en' : 'fil'}" role="region" aria-label="Reading passage" tabindex="0">${passageMarkup(p)}</div>`
        : `<h1 class="focus-word" lang="${p.language === 'English' ? 'en' : 'fil'}" aria-live="polite">${e(p.word)}</h1>`}
      ${btn(`${icon(p.running ? 'pause' : 'play')} ${timerAction} <kbd aria-hidden="true">Space</kbd>`, 'toggle-clock', p.running ? 'word-clock' : 'word-clock soft', 'id="startPauseButton" aria-keyshortcuts="Space"')}
    </div>
    ${teacher ? `<details class="focus-dock" id="wordControls">
      <summary>Controls</summary><div class="word-actions">
        ${btn('← Correct', 'score-word', 'soft', `data-result="correct" aria-keyshortcuts="ArrowLeft" ${p.running ? '' : 'disabled'}`)}
        ${btn('→ Incorrect', 'score-word', '', `data-result="incorrect" aria-keyshortcuts="ArrowRight" ${p.running ? '' : 'disabled'}`)}
        ${btn('↑ Not read properly', 'score-word', '', `data-result="missed" aria-keyshortcuts="ArrowUp" ${p.running ? '' : 'disabled'}`)}
      </div><div class="word-options">
        ${btn('Undo last word', 'undo-word', 'link small', p.position ? '' : 'disabled')}
        ${btn('Stop early', 'unfinished', 'link small')}${btn('Absent / skip', 'skip-reader', 'link small')}
        ${btn('Learner display', 'projector', 'link small')}${btn('Full screen', 'fullscreen', 'link small')}
      </div></details>` : ''}
  </section>`;
}

function enterPresentation() {
  if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
    document.documentElement.requestFullscreen().catch(() => {});
  }
}

function scoreWord(outcome) {
  const active = db.active, a = active?.attempt;
  if (view !== 'reading' || active?.stage !== 'reading' || !Array.isArray(a?.wordMarks) || modal.open) return;
  if (clockAnchor == null) {
    document.getElementById('startPauseButton')?.focus({ preventScroll: true });
    return;
  }
  updateClock();
  if (active.stage !== 'reading' || !markNextWord(a, outcome)) return;
  if (a.wordMarks.length === wordsOf(a.text).length) {
    pauseClock(); a.status = 'completed';
    if (a.mode === 'assessment' && a.pairing === 'whole') {
      active.stage = 'review'; view = 'review'; persist(); render();
    } else saveResult();
  } else { persist(); render(); }
}

function readerStrip(name, nextName, nextLine, caption) {
  return `<section class="reader-strip" aria-label="Reading order">
    <div class="reader-now"><span class="reader-label">Now reading</span><h1>${e(name)}</h1>${caption ? `<p>${e(caption)}</p>` : ''}</div>
    <div class="reader-next"><span class="reader-label">Up next</span><strong>${e(nextName || 'Last turn')}</strong>
      ${nextLine ? `<p class="next-line">${e(nextLine)}</p>` : ''}</div>
  </section>`;
}

function readingPage() {
  if (!db.active) { view = 'home'; return dashboard(); }
  if (Array.isArray(db.active.attempt.wordMarks)) return focusBoard(presentationData(db.active), true);
  const { attempt: a, queue, index, config } = db.active;
  const next = queue[index + 1], oneLine = config.pairing === 'lines', running = clockAnchor != null;
  const m = metrics({ ...a, status: 'completed' }), words = wordsOf(a.text);
  const finishLabel = oneLine ? next ? 'Save & next' : 'Save & finish' : 'Finish reading';
  const caption = `Turn ${index + 1} of ${queue.length} · ${a.language}`;
  return `<div class="session-screen">
    ${readerStrip(a.studentName, next?.studentName, oneLine ? next?.text : '', caption)}
    ${db.active.interrupted ? '<p class="paused-turn">Session restored. The timer is paused.</p>' : ''}
    <section class="stage-card" aria-label="Assigned reading">
      <div class="stage-meta"><span>${e(a.lessonTitle)}</span><span>${oneLine ? a.lineNumber ? `Line ${a.lineNumber} of ${a.lineCount}` : 'Assigned line' : 'Whole passage'}</span></div>
      <div id="readingText" class="reading-text ${['Salita', 'Pantig'].includes(a.level) ? 'words' : ''}" lang="${a.language === 'English' ? 'en' : 'fil'}" style="--reading-font:${Number(db.settings.fontSize)}px">${wordMarkup(a)}</div>
      ${wordTool !== 'error' ? `<p class="small muted">${wordTool === 'guide' ? 'Tap a word to guide the reader.' : 'Tap the last word reached.'}</p>` : ''}
    </section>
    <section class="turn-controls" aria-label="Timer and reading errors">
      <div class="turn-stats"><div><span>Reading time${a.limitSeconds ? ` · ${a.limitSeconds}s limit` : ''}</span><strong id="timerDisplay">${fmtTime(currentMs())}</strong></div>
        <div><span>Errors</span><strong id="errorCount">${m.errors}</strong></div></div>
      <div class="turn-buttons">
        ${btn(`${icon(running ? 'pause' : 'play')} ${running ? 'Pause timer' : a.started ? 'Resume timer' : 'Start timer'}`, 'toggle-clock', a.started ? '' : 'primary', 'id="startPauseButton"')}
        ${btn(`${icon('plus')} Error`, 'quick-error', 'danger', running ? '' : 'disabled')}
        ${btn(`${icon('check')} ${finishLabel}`, 'finish-reading', a.started ? 'primary' : '', a.started ? '' : 'disabled')}
      </div>
      <div class="minor-controls">${btn(`${icon('undo')} Undo mark`, 'undo', 'link small', undoStack.length ? '' : 'disabled')}
        ${btn('Absent / skip', 'skip-reader', 'link small')}${btn('Learner display', 'projector', 'link small')}</div>
    </section>
    <details class="more-panel card" id="readingTools"><summary>More reading tools</summary>
      <div class="scoring-tools" role="group" aria-label="Word marking">
      ${[['error','Mark errors'],['guide','Guide the reader'],['last','Last word read']].map(([tool, label]) => btn(label, 'word-tool', wordTool === tool ? 'selected' : '', `data-tool="${tool}" aria-pressed="${wordTool === tool}"`)).join('')}
      <select id="errorType" aria-label="Type of error">${[['misread','Misread word'],['omission','Skipped word'],['supplied','Teacher supplied the word']].map(([val, label]) => `<option value="${val}"${val === errorType ? ' selected' : ''}>${label}</option>`).join('')}</select></div>
      <div class="row">${btn('Self-corrected', 'self-correct', 'small')}${btn('Stopped early', 'unfinished', 'small')}${oneLine ? btn('Review result / add notes', 'review-completed', 'small') : ''}
      ${btn('Restart this turn', 'reset-attempt', 'small')}</div>
      ${a.errors.length ? `<div class="error-list"><strong>Marked errors</strong>${a.errors.map(x => `<span class="error-chip">${e(x.index == null ? 'Unspecified word' : words[x.index])}${x.corrected ? ' · self-corrected' : btn('Self-corrected', 'correct-error', 'link small', `data-id="${e(x.id)}"`)}</span>`).join('')}</div>` : ''}
      ${a.mode === 'practice' ? `<div class="row section-gap">${btn(oneLine ? 'Listen to this line' : 'Listen to model', 'listen', 'small', `data-lesson="${e(a.lessonId)}"`)}${btn('Stop audio', 'stop-audio', 'small')}${btn('Lesson audio', 'audio-manager', 'small', `data-lesson="${e(a.lessonId)}"`)}</div>` : ''}
      <p class="small muted">Space starts or pauses the timer. ↑ counts an error, → finishes the turn, and ↓ opens attendance.</p>
    </details>
  </div>`;
}
function wordMarkup(a) {
  let i = 0; const label = a.language === 'English' ? 'Word' : 'Salita';
  const word = value => { const index = i++; return `<button type="button" class="word ${a.errors.some(x => x.index === index && !x.corrected) ? 'mistake' : a.errors.some(x => x.index === index && x.corrected) ? 'corrected' : ''} ${a.cursor === index ? 'cursor' : ''} ${a.lastWordIndex === index ? 'last-word' : ''}" data-action="word" data-index="${index}" aria-label="${label} ${index + 1}: ${e(value)}">${e(value)}</button>`; };
  if (['Salita', 'Pantig'].includes(a.level)) return wordsOf(a.text).map(word).join('');
  return a.text.trim().split(/\n+/).map(p => `<p>${wordsOf(p).map(word).join(' ')}</p>`).join('');
}
function updateClock() {
  const a = db.active?.attempt; if (!a) return;
  const elapsed = currentMs(), el = document.querySelector('#timerDisplay');
  if (el) { el.textContent = fmtTime(elapsed); el.classList.toggle('running', clockAnchor != null); }
  if (clockAnchor != null && a.limitSeconds && elapsed >= a.limitSeconds * 1000) {
    a.elapsedMs = a.limitSeconds * 1000; clockAnchor = null; a.status = 'unfinished';
    db.active.stage = 'review'; view = 'review'; stopAudio(); persist(); render(); toast(Array.isArray(a.wordMarks) ? 'Time is up. Your word marks are ready to save.' : 'Naabot ang limitasyon ng oras. Itala ang huling salitang nabasa.');
  }
}
function pushUndo() {
  const a = db.active?.attempt; if (!a) return;
  undoStack.push({ errors: structuredClone(a.errors), cursor: a.cursor, lastWordIndex: a.lastWordIndex }); if (undoStack.length > 100) undoStack.shift();
}
function readingMark(action, index) {
  const a = db.active?.attempt;
  if (!a || db.active.stage !== 'reading') return;
  if (!a.started) return toast('Simulan muna ang orasan bago magmarka.');
  if (clockAnchor == null && action !== 'undo') return toast('Ipagpatuloy muna ang orasan bago magmarka.');
  if (action === 'undo') { const previous = undoStack.pop(); if (previous) Object.assign(a, previous); else return toast('Wala pang markang puwedeng i-undo.'); }
  else {
    pushUndo();
    if (action === 'quick-error') a.errors.push({ id: uid(), index: null, type: errorType, corrected: false });
    if (action === 'word') { a.cursor = index; if (wordTool === 'error') addWordError(a, index, errorType); if (wordTool === 'last') a.lastWordIndex = index; }
    if (action === 'self-correct') { const found = a.errors.findLast(x => !x.corrected && x.index === a.cursor) || a.errors.findLast(x => !x.corrected); if (found) found.corrected = true; else { undoStack.pop(); return toast('Wala pang error na puwedeng markahang self-corrected.'); } }
  }
  persist(); render();
}
function finishReading(status, review = false) {
  const active = db.active, a = active?.attempt;
  if (!a || active.stage !== 'reading') return;
  if (!a.started) return toast('Start the timer before recording a reading result.');
  updateClock();
  if (active.stage !== 'reading') return;
  pauseClock(); stopAudio(); a.status = status;
  if (status === 'completed') {
    a.lastWordIndex = wordsOf(a.text).length - 1;
    if (active.config.pairing === 'lines' && !review) return saveResult();
  }
  active.stage = 'review'; view = 'review'; persist(); render();
}

function collectReview() {
  if (view !== 'review' || !db.active) return;
  const a = db.active.attempt;
  for (const name of ['notes', 'teacherProfile', 'task1', 'task2', 'expression']) { const el = document.getElementById('review-' + name); if (el) a[name] = el.value; }
  const assisted = document.querySelector('#review-assisted'); if (assisted) a.assisted = assisted.checked;
}
function reviewPage() {
  if (!db.active) { view = 'home'; return dashboard(); }
  const { attempt: a, index, queue } = db.active, m = metrics(a), noRead = nonReading(a.status);
  const next = queue[index + 1], words = wordsOf(a.text), q = comprehension(a);
  return `<div class="review-screen">${heading('Reading result', `${a.studentName} · ${a.language} · ${a.lessonTitle}`)}
    <section class="card"><div class="card-head"><h2>${e(a.studentName)}</h2>${pill(statusText(a.status))}</div>
      ${noRead ? '<p>Attendance will be saved without a reading score.</p>' : `<div class="profile-summary compact"><div><span>Time</span><strong>${fmtTime(a.elapsedMs)}</strong></div>
        <div><span>Errors</span><strong>${m.errors}</strong></div><div><span>Accuracy</span><strong>${m.accuracy == null ? '—' : number(m.accuracy) + '%'}</strong></div></div>
        ${Array.isArray(a.wordMarks) ? `<p>${a.wordMarks.length} of ${words.length} words scored · ${m.correct} correct</p>` : `<div class="setup-selects"><div class="field"><label for="review-status">Reading result</label><select id="review-status"><option value="completed"${a.status === 'completed' ? ' selected' : ''}>Finished</option><option value="unfinished"${a.status === 'unfinished' ? ' selected' : ''}>Stopped early</option></select></div>
        ${a.status === 'unfinished' ? `<div class="field"><label for="lastWordSelect">Last word reached</label><select id="lastWordSelect"><option value=""${a.lastWordIndex < 0 && !a.noWordsRead ? ' selected' : ''}>Choose a word…</option><option value="-1"${a.noWordsRead ? ' selected' : ''}>No words read</option>${words.map((w, i) => `<option value="${i}"${a.lastWordIndex === i ? ' selected' : ''}>${i + 1}. ${e(w)}</option>`).join('')}</select></div>` : ''}</div>`}`}
    </section>
    ${noRead || !a.questions.length ? '' : `<details class="card more-panel" id="reviewQuestions"><summary>Comprehension · ${q.asked} of ${q.total} asked</summary>${a.questions.map((question, i) =>
      `<div class="comprehension-row"><h3>${i + 1}. ${e(question.question)}</h3><p class="answer">Answer guide · ${e(question.answer)}</p>
      <div class="choices" role="group" aria-label="Question ${i + 1}">${[[true,'Correct','good'],[false,'Incorrect','bad'],[null,'Not asked','neutral']].map(([value, label, cls]) => `<button data-action="answer" data-index="${i}" data-value="${value}" class="${a.answers[i] === value ? 'selected ' + cls : ''}" aria-pressed="${a.answers[i] === value}">${label}</button>`).join('')}</div></div>`).join('')}</details>`}
    <details class="card more-panel" id="reviewExtras"><summary>Notes and assessment details</summary>
      <div class="field"><label for="review-notes">Teacher notes</label><textarea id="review-notes" rows="3" maxlength="3000">${e(a.notes)}</textarea></div>
      <div class="field"><label for="review-teacherProfile">Reading profile from your scoresheet</label><input id="review-teacherProfile" value="${e(a.teacherProfile)}" maxlength="150"></div>
      ${noRead ? '' : `<div class="setup-selects">${[['task1','Task 1 score'],['task2','Task 2 score']].map(([key,label]) => `<div class="field"><label for="review-${key}">${label}</label><input type="number" min="0" max="1000" step="1" id="review-${key}" value="${e(a[key])}"></div>`).join('')}</div>
        <div class="field"><label for="review-expression">Expression rating</label><select id="review-expression"><option value="">Unrated</option>${[1,2,3,4,5].map(n => `<option value="${n}"${String(a.expression) === String(n) ? ' selected' : ''}>${n}</option>`).join('')}</select></div>
        <label class="check-row"><input type="checkbox" id="review-assisted"${a.assisted ? ' checked' : ''}> The reader received help</label>
        <p class="small muted">${m.attempted}/${m.total} words reached · ${m.correct}/${m.total} correct in the full text · ${number(m.wcpm,1)} correct words per minute</p>`}
    </details>
    <div class="review-handoff"><span>${next ? 'Up next · ' + e(next.studentName) : 'Last turn'}</span><div class="row">
      ${noRead || (Array.isArray(a.wordMarks) && a.wordMarks.length === words.length) ? '' : btn('Back to reading', 'back-reading')}${btn(next ? 'Save & next' : 'Save & finish', 'save-result', 'primary')}</div></div></div>`;
}
async function saveResult() {
  collectReview(); const active = db.active, a = active?.attempt; if (!a) return;
  if (!nonReading(a.status)) {
    if (a.elapsedMs <= 0) return toast('Kailangan muna ng aktuwal na oras ng pagbasa.');
    if (a.status === 'unfinished' && !Array.isArray(a.wordMarks) && a.lastWordIndex < 0 && !a.noWordsRead) return toast('Piliin ang huling salitang nabasa, o piliing walang nabasang salita.');
    for (const key of ['task1', 'task2']) if (a[key] !== '' && (!Number.isInteger(Number(a[key])) || Number(a[key]) < 0 || Number(a[key]) > 1000)) return toast('Maglagay ng wastong buong bilang sa task scores.');
    a.cursor = -1;
  } else { a.elapsedMs = 0; a.errors = []; if (Array.isArray(a.wordMarks)) a.wordMarks = []; a.answers = a.questions.map(() => null); a.lastWordIndex = -1; a.started = false; }
  if (!db.attempts.some(x => x.id === a.id)) db.attempts.push(structuredClone(a));
  active.completedIds.push(a.id); sessionIds = [...active.completedIds];
  const next = active.index + 1 < active.queue.length;
  if (next) { active.index++; loadQueueAttempt(); view = 'reading'; }
  else { db.active = null; clockAnchor = null; view = 'summary'; }
  persist(); render(); if (!next || !Array.isArray(a.wordMarks)) toast('Naka-save ang resulta ni ' + a.studentName + '.');
  if (a.mode === 'practice' && !nonReading(a.status) && db.settings.sound) successSound();
}
function summaryPage() {
  const records = sessionIds.map(id => db.attempts.find(a => a.id === id)).filter(Boolean);
  const participants = new Set(records.map(a => JSON.stringify([a.studentId, a.language])));
  const tasks = readingTasks(db.attempts.filter(a => participants.has(JSON.stringify([a.studentId, a.language]))));
  return `${heading('Session complete', `${records.length} ${records.length === 1 ? 'turn' : 'turns'} saved to Student Progress.`)}
    <div class="row section-gap">${btn(`${icon('chart')} Student Progress`, 'nav', 'primary', 'data-view="learners"')}${btn('New session', 'setup')}${btn('Export CSV', 'export-session')}</div>
    <section class="card section-gap"><h2>Reading results</h2>${turnHistory(records)}</section>
    ${tasks.map(task => taskCard(task, true)).join('')}`;
}
function skipDialog() {
  if (!db.active) return; pauseClock();
  showModal('Bakit hindi nakabasa?', '<p class="muted">Piliin ang wastong tala para sa mag-aaral. Walang reading score ang mga status na ito.</p>', `<div class="stack section-gap">${btn('Absent · wala sa klase', 'skip-reason', '', 'data-status="absent"')}${btn('Naroon · hindi pa kayang bumasa', 'skip-reason', '', 'data-status="unable"')}${btn('Hindi pa nasuri · babalikan', 'skip-reason', '', 'data-status="not_assessed"')}${btn('Bumalik sa pagbasa', 'close-modal', 'soft')}</div>`);
  render();
}

function editClass(id = '') {
  const c = db.classes.find(x => x.id === id);
  showModal(c ? 'Klase at mga Pangalan' : 'Bagong Klase', `<form id="classForm" data-id="${e(id)}"><div class="field"><label for="className">Pangalan ng klase</label><input id="className" name="name" value="${e(c?.name || '')}" placeholder="Hal. Grade 2 · Masipag" required maxlength="150"></div><div class="grid-even"><div class="field"><label for="classGrade">Baitang</label><select id="classGrade" name="grade">${['1', '2', '3', '4', '5', '6'].map(x => `<option${x === (c?.grade || '2') ? ' selected' : ''}>${x}</option>`).join('')}</select></div><div class="field"><label for="classSection">Seksyon</label><input id="classSection" name="section" value="${e(c?.section || '')}" maxlength="100"></div></div>${c?.students.length ? `<p class="small muted" style="margin-bottom:16px">May ${c.students.length} mag-aaral na sa klase. Nananatili ang kanilang mga record. Para baguhin ang pangalan, gamitin ang edit sa learner profile.</p>` : ''}<div class="field"><label for="rosterNames">${c ? 'Dagdag na mag-aaral' : 'Mga pangalan ng mag-aaral'}</label><textarea id="rosterNames" name="names" rows="7" placeholder="Isang pangalan sa bawat linya&#10;Maria Santos&#10;Juan Dela Cruz" maxlength="30000"></textarea></div><div class="dialog-actions">${btn('Bumalik', 'close-modal')}<button class="btn primary" type="submit">${icon('save')} I-save ang Klase</button></div></form>`);
}
function saveClass(form) {
  const fd = new FormData(form), names = String(fd.get('names')).split(/\n/).map(s => s.trim()).filter(Boolean);
  if (names.length > 300 || names.some(n => n.length > 200)) return toast('Hanggang 300 bagong pangalan lamang, at hanggang 200 character bawat pangalan.');
  const name = String(fd.get('name')).trim(); if (!name) return toast('Ilagay ang pangalan ng klase.');
  let c = db.classes.find(x => x.id === form.dataset.id);
  const isNew = !c;
  if (!c) c = { id: uid(), students: [] };
  const keys = new Set(c.students.map(s => s.name.toLocaleLowerCase()));
  if (names.some(n => keys.has(n.toLocaleLowerCase())) || new Set(names.map(n => n.toLocaleLowerCase())).size !== names.length) return toast('May magkakaparehong pangalan. Lagyan ng gitnang pangalan o ibang pagkakakilanlan para hiwalay ang records.');
  if (isNew) db.classes.push(c);
  Object.assign(c, { name, grade: fd.get('grade'), section: String(fd.get('section')).trim() });
  names.forEach((name, i) => c.students.push({ id: uid(), name, avatar: Object.keys(AVATARS)[i % 5] }));
  db.settings.classId = c.id; persist(); modal.close(); render(); toast('Naka-save ang klase at mga pangalan.');
}
function editStudent(id) {
  const s = studentById(id); if (!s) return;
  showModal('I-edit ang Mag-aaral', `<form id="studentForm" data-id="${e(id)}"><div class="field"><label for="studentName">Pangalan</label><input id="studentName" name="name" value="${e(s.name)}" maxlength="200" required></div><div class="field"><label for="studentAvatar">Avatar</label><select id="studentAvatar" name="avatar">${Object.entries(AVATARS).map(([k, v]) => `<option value="${k}"${k === s.avatar ? ' selected' : ''}>${v} ${k}</option>`).join('')}</select></div><p class="small muted">Mananatiling nakakabit sa mag-aaral ang kanyang dating records kahit magbago ang pangalan.</p><div class="dialog-actions">${btn('Bumalik', 'close-modal')}<button class="btn primary" type="submit">I-save</button></div></form>`);
}
function editLesson(id = '') {
  const l = db.lessons.find(x => x.id === id);
  showModal(l ? 'I-edit ang Babasahin' : 'Bagong Babasahin', `<form id="lessonForm" data-id="${e(id)}"><div class="field"><label for="lessonTitle">Pamagat</label><input id="lessonTitle" name="title" value="${e(l?.title || '')}" maxlength="200" required></div><div class="grid-even"><div class="field"><label for="editLanguage">Wika</label><select id="editLanguage" name="language">${languageOptions(l?.language || 'Filipino')}</select></div><div class="field"><label for="editLevel">Uri</label><select id="editLevel" name="level">${['Pantig', 'Salita', 'Pangungusap', 'Kuwento'].map(x => `<option${x === (l?.level || 'Kuwento') ? ' selected' : ''}>${x}</option>`).join('')}</select></div></div><div class="field"><label for="lessonSkill">Kasanayan / topic</label><input id="lessonSkill" name="skill" value="${e(l?.skill || '')}" maxlength="200" placeholder="Hal. Pagbasa ng salitang may kambal-katinig"></div><div class="field"><label for="lessonText">Teksto o mga salitang babasahin</label><textarea id="lessonText" name="text" rows="7" maxlength="30000" required>${e(l?.text || '')}</textarea><small>Gumamit ng bagong linya para sa bawat salita o pangungusap. Walang awtomatikong pagbabago sa iyong teksto.</small></div><div class="field"><label for="lessonQuestions">Tanong at gabay na sagot (opsyonal)</label><textarea id="lessonQuestions" name="questions" rows="5" placeholder="Isang tanong bawat linya: Tanong | Gabay na sagot" maxlength="30000">${e((l?.questions || []).map(q => q.question + ' | ' + q.answer).join('\n'))}</textarea><small>Halimbawa: Sino ang nagdala ng payong? | Si Shantal.</small></div><p class="small muted">Ang dating reading attempts ay may sariling kopya ng passage. Hindi mababago ang kanilang scores kapag in-edit ang babasahin.</p><div class="dialog-actions">${l ? btn(`${icon('mic')} Lesson audio`, 'audio-manager', '', `data-lesson="${e(l.id)}"`) : ''}${btn('Bumalik', 'close-modal')}<button class="btn primary" type="submit">${icon('save')} I-save ang Babasahin</button></div></form>`);
}
function saveLesson(form) {
  const fd = new FormData(form), title = fd.get('title').trim(), text = fd.get('text').trim();
  const lines = fd.get('questions').split('\n').map(x => x.trim()).filter(Boolean);
  if (!title || !text) return toast('Ilagay ang pamagat at babasahin.');
  if (lines.length > 30 || lines.some(x => !x.includes('|'))) return toast('Gamitin ang Tanong | Gabay na sagot sa bawat linya. Hanggang 30 tanong lamang.');
  const questions = lines.map(x => { const [question, ...answer] = x.split('|'); return { question: question.trim(), answer: answer.join('|').trim() }; });
  if (questions.some(q => !q.question || !q.answer || q.question.length > 1000 || q.answer.length > 1500)) return toast('Kailangan ng tanong at gabay na sagot sa bawat linya.');
  let l = db.lessons.find(x => x.id === form.dataset.id);
  if (!l) { l = { id: uid(), color: 'sky' }; db.lessons.push(l); }
  Object.assign(l, { title, text, language: fd.get('language'), level: fd.get('level'), skill: fd.get('skill').trim(), questions, updatedAt: new Date().toISOString() });
  persist(); modal.close(); render(); toast('Naka-save ang babasahin.');
}

function selectedReportAttempts() {
  return db.attempts.filter(a => a.classId === activeClass()?.id && a.language === reportLanguage && (!reportMode || a.mode === reportMode) && (!reportPeriod || a.period === reportPeriod) && (!reportLesson || a.lessonId === reportLesson) && (!reportStudent || a.studentId === reportStudent));
}
function downloadFile(name, content, type = 'application/json') {
  const blob = content instanceof Blob ? content : new Blob([content], { type });
  const url = URL.createObjectURL(blob), a = document.createElement('a'); a.href = url; a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(url), 10000);
}
function reportDialog(id) {
  const student = studentById(id); if (!student) return;
  showModal('Download report', `<form id="studentReportForm" data-student="${e(id)}"><p>${e(student.name)} · ${e(student.className)}</p>
    <div class="setup-selects section-gap"><div class="field"><label for="studentReportLanguage">Language</label><select id="studentReportLanguage" name="scope">${languageOptions(profileLanguage)}<option value="Both">Filipino and English</option></select></div>
    <div class="field"><label for="studentReportFormat">File format</label><select id="studentReportFormat" name="format"><option value="pdf">PDF (.pdf)</option><option value="docx">Word (.docx)</option><option value="xlsx">Excel (.xlsx)</option></select></div></div>
    <p class="muted small">Includes reading times, correct and missed words, and assigned practice.</p>
    <div id="reportStatus" role="status" class="small"></div><div class="dialog-actions">${btn('Cancel', 'close-modal')}<button class="btn primary" type="submit">${icon('download')} Download</button></div></form>`);
}

async function downloadStudentReport(form) {
  const button = form.querySelector('[type="submit"]'), status = form.querySelector('#reportStatus');
  if (button.disabled) return;
  const fd = new FormData(form), student = studentById(form.dataset.student), format = fd.get('format'), scope = fd.get('scope');
  if (!student) return;
  button.disabled = true; status.textContent = 'Preparing your report…';
  try {
    const report = buildStudentReport(student, db.school, db.attempts, scope);
    const blob = await downloadContent(report, format);
    const name = (student.name.replace(/[^\p{L}\p{N}._-]+/gu, '-').slice(0, 100) || 'Student');
    const day = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Manila' }).format(new Date()).replace(/[^0-9]+/g, '-');
    downloadFile(`TAGASUBAYBAY-${name}-${scope}-${day}.${format}`, blob);
    status.textContent = 'Report ready.'; if (form.isConnected && modal.open) modal.close();
    toast('Your ' + ({ pdf: 'PDF', docx: 'Word', xlsx: 'Excel' })[format] + ' report is ready.');
  } catch (err) { status.textContent = 'Could not create the report. ' + err.message; }
  finally { button.disabled = false; }
}

function exportCSV(attempts) {
  const rows = [['Date (ISO)', 'Class', 'Learner', 'Language', 'Passage', 'Text snapshot', 'Mode', 'Period', 'Tool/version', 'Status', 'Time seconds', 'Limit seconds', 'Total words', 'Words attempted', 'Errors in attempted words', 'Correct words', 'Accuracy in attempted words (%)', 'Correct share of full passage (%)', 'CWPM', 'WPM', 'Unreached words', 'Self corrections', 'Comprehension correct', 'Comprehension asked', 'Comprehension not asked', 'Task 1 score', 'Task 2 score', 'Teacher reading profile', 'Expression rating', 'Assisted', 'Difficult words', 'Notes', 'Word-by-word results']];
  for (const a of attempts) {
    const m = metrics(a), q = comprehension(a), words = wordsOf(a.text);
    rows.push([a.date, db.classes.find(c => c.id === a.classId)?.name || '', a.studentName, a.language, a.lessonTitle, a.text, a.mode, a.period, a.toolVersion, statusText(a.status), nonReading(a.status) ? '' : (a.elapsedMs / 1000).toFixed(1), a.limitSeconds || '', m.total, m.attempted, m.errors, m.correct, m.accuracy?.toFixed(2), m.passageAccuracy?.toFixed(2), m.wcpm?.toFixed(2), m.wpm?.toFixed(2), m.unreached, m.selfCorrections, q.correct, q.asked, q.total - q.asked, a.task1, a.task2, a.teacherProfile, a.expression, a.assisted ? 'Yes' : 'No', a.errors.filter(x => !x.corrected && x.index != null && (a.status === 'completed' || x.index <= a.lastWordIndex)).map(x => words[x.index]).join('; '), a.notes, Array.isArray(a.wordMarks) && !nonReading(a.status) ? words.map((w, i) => `${i + 1}. ${w} (${wordResultLabel(a.wordMarks[i])})`).join(' | ') : '']);
  }
  downloadFile('TAGASUBAYBAY_Reading_Records.csv', csv(rows), 'text/csv;charset=utf-8'); toast('Handa na ang CSV download.');
}
function attemptDetails(id) {
  const a = db.attempts.find(x => x.id === id); if (!a) return;
  const m = metrics(a), q = comprehension(a), words = wordsOf(a.text);
  showModal('Reading Record · ' + a.studentName, `<p class="muted small">${dateLabel(a.date)} · ${timeLabel(a.date)} · ${e(a.language)} · ${e(a.mode)} · ${e(a.period)}</p><h3 class="section-gap">${e(a.lessonTitle)}</h3><div class="result-grid"><div class="result-tile"><strong>${nonReading(a.status) ? '—' : fmtTime(a.elapsedMs)}</strong><small>Oras</small></div><div class="result-tile"><strong>${m.errors ?? '—'}</strong><small>Errors</small></div><div class="result-tile"><strong>${m.accuracy == null ? '—' : number(m.accuracy) + '%'}</strong><small>Tama sa nabasa</small></div><div class="result-tile"><strong>${number(m.wcpm, 1)}</strong><small>CWPM</small></div></div><p class="small">Status: <strong>${e(statusText(a.status))}</strong><br>Nabasa: ${m.attempted}/${m.total} · Tama sa buong passage: ${number(m.passageAccuracy)}%<br>Pag-unawa: ${q.correct}/${q.asked} naitanong · ${q.total - q.asked} hindi naitanong<br>Teacher profile: ${e(a.teacherProfile || 'Walang naitala')}<br>Tool / version: ${e(a.toolVersion || 'Sariling activity')}<br>May tulong: ${a.assisted ? 'Oo' : 'Wala'}</p><div class="lesson-preview section-gap">${e(a.text)}</div>${Array.isArray(a.wordMarks) && !nonReading(a.status) ? `<h3 class="section-gap">Word results</h3><ol class="word-result-list">${words.map((word, i) => `<li><span>${e(word)}</span> <strong>${e(wordResultLabel(a.wordMarks[i]))}</strong></li>`).join('')}</ol>` : a.errors.length ? `<h3 class="section-gap">Mga marka</h3><div class="word-bank section-gap">${a.errors.map(x => `<span>${e(x.index == null ? 'Hindi tinukoy na salita' : words[x.index])}<small>${x.corrected ? 'Self-corrected' : a.status === 'unfinished' && x.index != null && x.index > a.lastWordIndex ? 'Hindi naabot' : e(x.type)}</small></span>`).join('')}</div>` : ''}${a.notes ? `<div class="note section-gap">${e(a.notes)}</div>` : ''}`, `<div class="dialog-actions">${btn('Progress ng mag-aaral', 'profile', 'soft', `data-id="${e(a.studentId)}"`)}${btn('Isara', 'close-modal')}</div>`);
}
function ranking() {
  const records = selectedReportAttempts().filter(a => a.status === 'completed');
  const base = records.at(-1); if (!base) return toast('Wala pang natapos na pagbasa para sa passage na ito.');
  const group = records.filter(a => Array.isArray(a.wordMarks) === Array.isArray(base.wordMarks) && a.text === base.text && a.limitSeconds === base.limitSeconds && a.mode === base.mode && a.assisted === base.assisted);
  const latest = [...new Map(group.map(a => [a.studentId, a])).values()].sort((a, b) => metrics(b).accuracy - metrics(a).accuracy || metrics(b).wcpm - metrics(a).wcpm);
  showModal('Ranking · Parehong Passage', `<p class="small muted">${e(base.lessonTitle)} · ${e(base.language)} · ${e(base.mode)} · ${base.limitSeconds || 'walang'} limit sa segundo · ${base.assisted ? 'may tulong' : 'walang tulong'}. Pinakahuling natapos na attempt bawat learner.</p><div class="section-gap">${latest.map((a, i) => `<div class="list-row"><strong>${i + 1}.</strong><div class="grow"><strong>${e(a.studentName)}</strong><small>${number(metrics(a).accuracy)}% tama · ${number(metrics(a).wcpm, 1)} CWPM · ${fmtTime(a.elapsedMs)}</small></div>${i < 3 ? ['🥇', '🥈', '🥉'][i] : ''}</div>`).join('')}</div><div class="note section-gap">Katumpakan muna, kasunod ang correct words per minute. Tingnan din ang sariling progress at pag-unawa ng bawat mag-aaral.</div>`);
}
function openAudioDB() {
  return new Promise((resolve, reject) => { const req = indexedDB.open('tagasubaybay-audio', 1); req.onupgradeneeded = () => req.result.createObjectStore('audio'); req.onsuccess = () => resolve(req.result); req.onerror = () => reject(req.error); });
}
async function audioStore(action, id, value) {
  audioDB ||= await openAudioDB();
  return new Promise((resolve, reject) => {
    const tx = audioDB.transaction('audio', action === 'get' || action === 'getAll' ? 'readonly' : 'readwrite');
    const store = tx.objectStore('audio'), req = action === 'getAll' ? store.getAll() : action === 'put' ? store.put(value, id) : action === 'delete' ? store.delete(id) : store.get(id);
    let result; req.onsuccess = () => { result = req.result; }; tx.oncomplete = () => resolve(result); tx.onerror = () => reject(tx.error); tx.onabort = () => reject(tx.error || new Error('Audio save interrupted'));
  });
}
function stopAudio() { window.speechSynthesis?.cancel(); const audio = document.querySelector('#modelAudio'); if (audio) audio.pause(); if (audioURL) { URL.revokeObjectURL(audioURL); audioURL = null; } }
async function listen(lessonId) {
  const attempt = db.active?.attempt;
  if (attempt?.mode === 'assessment') return toast('Model audio is available in practice.');
  const lesson = db.lessons.find(item => item.id === lessonId);
  if (!lesson) return;
  pauseClock(); stopAudio();
  if (attempt) render();
  const assignedLine = attempt?.pairing === 'lines' && attempt.lessonId === lessonId;
  const text = assignedLine ? attempt.text : lesson.text;
  const markAssisted = () => {
    if (attempt && db.active?.attempt.id === attempt.id) { attempt.assisted = true; persist(); }
  };
  const stored = text === lesson.text ? await audioStore('get', lessonId).catch(() => null) : null;
  if (stored?.blob) {
    audioURL = URL.createObjectURL(stored.blob);
    let el = document.querySelector('#modelAudio');
    if (!el) { el = document.createElement('audio'); el.id = 'modelAudio'; el.hidden = true; document.body.appendChild(el); }
    el.src = audioURL;
    try { await el.play(); markAssisted(); } catch { toast('Tap Listen again to play the audio.'); }
    return;
  }
  const lang = lesson.language === 'English' ? 'en' : 'fil';
  const voices = window.speechSynthesis?.getVoices() || [];
  const voice = voices.find(v => v.lang.toLowerCase().startsWith(lang) || lang === 'fil' && v.lang.toLowerCase().startsWith('tl'));
  if (!voice) return toast('This device has no matching reading voice.');
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.voice = voice; utterance.lang = voice.lang; utterance.rate = .8; utterance.onstart = markAssisted;
  speechSynthesis.speak(utterance);
}
async function audioManager(id) {
  pauseClock(); audioLessonId = id; const lesson = db.lessons.find(l => l.id === id); if (!lesson) return;
  const stored = await audioStore('get', id).catch(() => null); stopAudio();
  if (stored?.blob) audioURL = URL.createObjectURL(stored.blob);
  showModal('Lesson Audio · ' + lesson.title, `<p class="small muted">Mag-record ng malinaw na pagbasa o mag-import ng sariling audio. Ginagamit lamang ito sa practice mode.</p><div class="audio-row section-gap">${stored ? `<strong class="small">May naka-save na audio</strong><audio id="modelAudio" controls src="${audioURL}"></audio>` : '<p class="muted small">Wala pang naka-save na audio para sa babasahing ito.</p>'}<div id="recordingStatus" class="small muted"></div></div><div class="row section-gap">${btn(`${icon('mic')} Simulan ang Recording`, 'record-audio', 'primary', 'id="recordAudioButton"')}${btn('Ihinto at I-save', 'stop-recording', '', 'id="stopRecordingButton" disabled')}${btn(`${icon('upload')} Import Audio`, 'import-audio')}</div><div class="note section-gap">Audio ay naka-save sa device at kasama sa data backup. Hanggang 10 MB bawat file o dalawang minutong recording.</div>`, `<div class="dialog-actions">${btn('Isara', 'close-modal')}</div>`);
}
async function recordAudio() {
  if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) return toast('Hindi suportado ang microphone recording dito. Maaari kang mag-import ng audio.');
  try {
    recordingStream = await navigator.mediaDevices.getUserMedia({ audio: true }); const stream = recordingStream, chunks = []; mediaRecorder = new MediaRecorder(stream); const recorder = mediaRecorder;
    recorder.ondataavailable = ev => { if (ev.data.size) chunks.push(ev.data); };
    recorder.onstop = async () => {
      stream.getTracks().forEach(t => t.stop()); const blob = new Blob(chunks, { type: recorder.mimeType || 'audio/webm' });
      if (blob.size > 10 * 1024 * 1024) return toast('Masyadong malaki ang recording. Subukan ang mas maikling audio.');
      try { await audioStore('put', audioLessonId, { id: audioLessonId, blob }); toast('Naka-save ang lesson audio.'); await audioManager(audioLessonId); } catch { toast('Hindi ma-save ang audio. Suriin ang libreng storage ng device.'); }
    };
    mediaRecorder.start(); document.querySelector('#recordAudioButton').disabled = true; document.querySelector('#stopRecordingButton').disabled = false; document.querySelector('#recordingStatus').textContent = 'Nagre-record…';
    setTimeout(() => { if (recorder.state === 'recording') recorder.stop(); }, 120000);
  } catch { toast('Hindi nabuksan ang microphone. Maaari kang mag-import ng audio file.'); }
}
async function backup() {
  pauseClock(); toast('Inihahanda ang backup…');
  const data = structuredClone(db); data.active = null; delete data.pausedSessions; data.backupDate = new Date().toISOString();
  const audios = await audioStore('getAll').catch(() => []); data.audio = [];
  for (const audio of audios) {
    const dataURL = await new Promise((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(reader.result); reader.onerror = reject; reader.readAsDataURL(audio.blob); });
    data.audio.push({ id: audio.id, dataURL });
  }
  downloadFile('TAGASUBAYBAY_Backup_' + new Date().toISOString().slice(0, 10) + '.json', JSON.stringify(data)); toast('Handa na ang backup download.');
}
async function importBackup(file) {
  if (db.active) return toast('I-save muna ang kasalukuyang sesyon bago mag-import ng backup.');
  if (!file || file.size > 80 * 1024 * 1024) return toast('Pumili ng backup na hanggang 80 MB.');
  try {
    const raw = JSON.parse(await file.text()), incoming = validateBackup(raw), recordings = Array.isArray(raw.audio) ? raw.audio : [];
    if (recordings.length > 1000 || recordings.some(r => typeof r.id !== 'string' || typeof r.dataURL !== 'string' || r.dataURL.length > 15 * 1024 * 1024 || !/^data:audio\/[a-zA-Z0-9.+-]+;base64,[A-Za-z0-9+/=]*$/.test(r.dataURL))) throw new Error('Hindi wasto ang audio sa backup.');
    showModal('Ibalik ang Backup', `<p class="muted">May ${incoming.classes.length} klase, ${incoming.lessons.length} babasahin, at ${incoming.attempts.length} reading records sa file.</p><div class="note section-gap">Idaragdag ang mga bagong record. Mananatili ang kasalukuyang data; hindi papalitan ang mga record na mayroon nang parehong ID.</div>`, `<div class="dialog-actions">${btn('Bumalik', 'close-modal')}${btn('Pagsamahin ang mga Record', 'confirm-restore', 'primary')}</div>`);
    pendingRestore = { incoming, recordings };
  } catch (err) { toast(err.message || 'Hindi mabasa ang backup file.'); }
}
let pendingRestore;
async function confirmRestore() {
  if (!pendingRestore) return;
  const { incoming, recordings } = pendingRestore; let added = 0;
  for (const c of incoming.classes) {
    const existing = db.classes.find(x => x.id === c.id);
    if (!existing) db.classes.push(c);
    else for (const s of c.students) if (!allStudents().some(x => x.id === s.id)) existing.students.push(s);
  }
  for (const l of incoming.lessons) if (!db.lessons.some(x => x.id === l.id)) db.lessons.push(l);
  for (const a of incoming.attempts) if (!db.attempts.some(x => x.id === a.id)) { db.attempts.push(a); added++; }
  db.attempts.sort((a, b) => new Date(a.date) - new Date(b.date));
  for (const r of recordings) {
    if (await audioStore('get', r.id).catch(() => null)) continue;
    const [meta, encoded] = r.dataURL.split(','), bytes = Uint8Array.from(atob(encoded), c => c.charCodeAt(0));
    await audioStore('put', r.id, { id: r.id, blob: new Blob([bytes], { type: meta.slice(5, meta.indexOf(';')) }) }).catch(() => toast('May audio na hindi na-save. Nananatili ang reading records.'));
  }
  pendingRestore = null; persist(); modal.close(); render(); toast(`${added} bagong reading records ang naidagdag.`);
}
function broadcast() {
  if (!channel || isProjector || !db) return;
  const active = db.active;
  let data = {};
  if (active && view === 'reading') {
    const a = active.attempt, next = active.queue[active.index + 1];
    data = Array.isArray(a.wordMarks) ? presentationData(active) : {
      name: a.studentName, nextName: next?.studentName || '', nextLine: active.config.pairing === 'lines' ? next?.text || '' : '',
      caption: `Turn ${active.index + 1} of ${active.queue.length} · ${a.language}`,
      title: a.lessonTitle, text: a.text, cursor: a.cursor, fontSize: db.settings.fontSize, time: db.settings.showProjectorTimer ? fmtTime(currentMs()) : '', language: a.language
    };
  }
  channel.postMessage({ type: 'reading', from: controllerId, data });
}
function tickProjection() {
  if (!projectedTurn) return;
  const elapsed = projectedTurn.elapsedMs + (projectedTurn.running ? performance.now() - receivedAt : 0);
  const el = document.getElementById('timerDisplay');
  if (el) el.textContent = fmtTime(projectedTurn.limitSeconds ? Math.min(elapsed, projectedTurn.limitSeconds * 1000) : elapsed);
}

function projectorPage(data = {}) {
  const previous = projectedTurn;
  projectedTurn = data.wordMode ? data : null;
  receivedAt = performance.now();
  if (projectedTurn) {
    if (!previous || previous.attemptId !== data.attemptId || previous.position !== data.position || previous.passage !== data.passage || previous.running !== data.running || previous.started !== data.started || previous.correct !== data.correct || previous.fontSize !== data.fontSize || previous.wordFontSize !== data.wordFontSize) {
      root.innerHTML = focusBoard(data, false);
      keepCurrentWordVisible();
    }
    tickProjection(); return;
  }
  let i = 0;
  root.innerHTML = data.text ? `<main class="projector projector-simple">
    ${readerStrip(data.name, data.nextName, data.nextLine, data.caption)}
    <div class="projector-text" style="font-size:${readingSize(data, 'passage')}px" lang="${data.language === 'English' ? 'en' : 'fil'}"><div>${linesOf(data.text).map(p =>
      `<p>${wordsOf(p).map(w => `<span class="projector-word${i++ === data.cursor ? ' current' : ''}">${e(w)}</span>`).join(' ')}</p>`).join('')}</div></div>
    <footer class="projector-label">${e(data.title)}${data.time ? ` · ${e(data.time)}` : ''}</footer></main>`
    : '<main class="boot"><img src="./assets/book-crest.webp" width="112" height="61" alt=""><h1>Ready to read</h1><p>Waiting for the next reader.</p></main>';
}
async function openProjector() {
  if (native) await native.openProjector();
  else { const win = window.open(new URL('./index.html?projector=1&owner=' + encodeURIComponent(controllerId) + (qaMode ? '&qa=1' : ''), location.href).href, 'tagasubaybay-learner-' + controllerId, 'popup,width=1200,height=800'); if (!win) toast('Payagan ang popup para mabuksan ang learner display.'); }
  setTimeout(broadcast, 600);
}
function updateMessage() {
  const status = updateState?.status;
  if (restarting) return 'Restarting TAGASUBAYBAY…';
  if (!status) return !native && !navigator.onLine ? 'Offline. Connect to check for updates.' : 'Check for a newer version.';
  return ({
    checking: 'Checking for updates…', available: updateState.version ? `Version ${updateState.version} is available.` : 'A web update is available.',
    none: 'You have the latest version.', downloading: `Downloading… ${Math.round(updateState.percent || 0)}%`,
    downloaded: 'Update ready. Your saved readings will be here when the app reopens.', error: updateState.message || 'Could not check for updates.'
  })[status] || '';
}
async function checkUpdate() {
  if (desktopUpdateInProgress || restarting || updateState?.status === 'checking') return;
  const fail = message => { updateState = { status: 'error', message }; if (view === 'settings') render(); };
  updateState = { status: 'checking' }; render();
  if (native) {
    try { await native.checkUpdate(); } catch { fail('Could not reach GitHub. Check your connection and try again.'); }
    return;
  }
  if (!swRegistration) return fail('Open the hosted app online to check for web updates.');
  try {
    await swRegistration.update();
    const installing = swRegistration.installing;
    if (installing && !['installed', 'redundant'].includes(installing.state)) {
      await new Promise(resolve => {
        const finish = () => { clearTimeout(timeout); installing.removeEventListener('statechange', changed); resolve(); };
        const changed = () => { if (['installed', 'redundant'].includes(installing.state)) finish(); };
        const timeout = setTimeout(finish, 15000); installing.addEventListener('statechange', changed); changed();
      });
    }
    if (swRegistration.installing) return fail('The update is still downloading. Check again shortly.');
    updateState = { status: swRegistration.waiting ? 'available' : 'none' };
    if (view === 'settings') render();
  } catch { fail('Could not check for updates. Check your connection and try again.'); }
}
async function applyUpdate() {
  if (desktopUpdateInProgress || restarting) return;
  const pauseFirst = () => toast('Choose Home to save and pause reading before restarting.');
  if (db.active) return pauseFirst();
  if (!native && !swRegistration?.waiting) return checkUpdate();
  const downloaded = updateState?.status === 'downloaded';
  try {
    if (native) {
      desktopUpdateInProgress = true;
      if (!downloaded) {
        updateState = { status: 'downloading', percent: 0 }; render();
        await native.downloadUpdate();
      }
    }
    if (db.active) return pauseFirst();
    restarting = true;
    if (!await persist()) { restarting = false; return; }
    if (view === 'settings') render();
    if (native) await native.installUpdate();
    else { applyingWebUpdate = true; swRegistration.waiting.postMessage('ACTIVATE_UPDATE'); }
  } catch (err) {
    restarting = false; applyingWebUpdate = false;
    updateState = { status: 'error', message: 'Update interrupted. Check for updates to try again.' };
    toast(updateState.message);
  } finally {
    desktopUpdateInProgress = false;
    if (view === 'settings') render();
  }
}
function help() {
  showModal('Reading guide', `<div class="stack">
    <p>Choose <strong>Start</strong>. With <strong>One line per student</strong>, each new row goes to the next reader. Choose a passage or paste your own English or Filipino lines.</p>
    <p>When the first word appears, press <strong>Space</strong> or select <strong>Start timer</strong>. Each learner waits at zero until you start their turn. Press <strong>←</strong> for correct, <strong>→</strong> for incorrect, or <strong>↑</strong> for not read properly. Each mark moves one word. Press <strong>Space</strong> again to pause or resume on the same word. Open <strong>Controls</strong> for touch buttons, undo, attendance, or the learner display.</p>
    <p><strong>Whole passage</strong> shows the entire text. Each mark moves the highlight to the next word. Use <strong>Home</strong> to pause and save your place. From Home, continue a saved reading or start a different passage.</p>
    <p>The last mark saves the line and brings up the next reader. For whole-passage assessments, finish the comprehension review and save the result.</p>
    <p>In <strong>Student Progress</strong>, choose a learner to practice missed words or download their report as PDF, Word, or Excel. Open <strong>Settings</strong> for app updates, classes, passages, and backups.</p></div>`);
}
function successSound() {
  try { const Audio = window.AudioContext || window.webkitAudioContext, ctx = new Audio(); [523.25, 659.25, 783.99].forEach((frequency, i) => { const osc = ctx.createOscillator(), gain = ctx.createGain(), t = ctx.currentTime + i * .1; osc.frequency.value = frequency; gain.gain.setValueAtTime(0, t); gain.gain.linearRampToValueAtTime(.035, t + .01); gain.gain.exponentialRampToValueAtTime(.001, t + .17); osc.connect(gain).connect(ctx.destination); osc.start(t); osc.stop(t + .19); }); setTimeout(() => ctx.close(), 600); } catch { /* Sound is optional. */ }
}

document.addEventListener('click', async ev => {
  const el = ev.target.closest('[data-action]'); if (!el || el.disabled) return;
  ev.preventDefault(); const action = el.dataset.action;
  if (view === 'review') collectReview();
  try {
    switch (action) {
      case 'nav': if (modal.open) modal.close(); nav(el.dataset.view); break;
      case 'close-modal': if (mediaRecorder?.state === 'recording') { toast('Ihinto at i-save muna ang recording.'); break; } stopAudio(); modal.close(); break;
      case 'setup': setupDialog({ lesson: el.dataset.lesson, student: el.dataset.student, language: el.dataset.language }); break;
      case 'resume': resumeSession(document.getElementById('pausedSession')?.value); break;
      case 'profile': if (modal.open) modal.close(); studentId = el.dataset.id; profileLanguage = el.dataset.language || db.attempts.findLast(a => a.studentId === studentId)?.language || 'Filipino'; profileLesson = ''; nav('profile'); break;
      case 'profile-language': profileLanguage = el.dataset.language; profileLesson = ''; render(); break;
      case 'edit-class': editClass(el.dataset.id || ''); break;
      case 'edit-student': editStudent(el.dataset.id); break;
      case 'edit-lesson': editLesson(el.dataset.id || ''); break;
      case 'toggle-clock': handleReadingCommand('toggle'); break;
      case 'score-word': scoreWord(el.dataset.result); break;
      case 'switch-display': {
        const active = db.active;
        if (!active || !Array.isArray(active.attempt.wordMarks)) break;
        if (active.attempt.wordMarks.length) active.attempt.mixedDisplay = true;
        active.config.scoring = active.attempt.scoring === 'passage' ? 'words' : 'passage';
        active.attempt.scoring = active.config.scoring;
        persist(); render(); break;
      }
      case 'undo-word': if (db.active && undoLastWord(db.active.attempt)) { persist(); render(); } break;
      case 'fullscreen': enterPresentation(); break;
      case 'quick-error': case 'undo': case 'self-correct': readingMark(action); break;
      case 'word': readingMark('word', Number(el.dataset.index)); break;
      case 'word-tool': wordTool = el.dataset.tool; render(); break;
      case 'correct-error': {
        const found = db.active?.attempt.errors.find(x => x.id === el.dataset.id); if (found) { pushUndo(); found.corrected = true; persist(); render(); } break;
      }
      case 'finish-reading': finishReading('completed'); break;
      case 'review-completed': finishReading('completed', true); break;
      case 'unfinished': finishReading('unfinished'); break;
      case 'back-reading': collectReview(); if (db.active) { db.active.stage = 'reading'; view = 'reading'; persist(); render(); } break;
      case 'save-result': await saveResult(); break;
      case 'answer': db.active.attempt.answers[Number(el.dataset.index)] = el.dataset.value === 'true' ? true : el.dataset.value === 'false' ? false : null; persist(); render(); break;
      case 'skip-reader': skipDialog(); break;
      case 'skip-reason':
        db.active.attempt.status = el.dataset.status; modal.close();
        if (db.active.config.pairing === 'lines') await saveResult();
        else { db.active.stage = 'review'; view = 'review'; persist(); render(); }
        break;
      case 'reset-attempt':
        pauseClock(); showModal('Ulitin ang kasalukuyang attempt?', '<p class="muted">Magsisimula muli ang oras at mga marka ng hindi pa na-save na attempt. Nananatili ang mga dati nang na-save na records.</p>', `<div class="dialog-actions">${btn('Bumalik', 'close-modal')}${btn('Simulan Muli', 'confirm-reset', 'primary')}</div>`); render(); break;
      case 'confirm-reset': loadQueueAttempt(); persist(); modal.close(); view = 'reading'; render(); break;
      case 'font-up': resizeReading(1); break;
      case 'font-down': resizeReading(-1); break;
      case 'select-all-students': document.querySelectorAll('#setupStudents input').forEach(x => { x.checked = true; }); refreshSetup(); break;
      case 'attempt-details': attemptDetails(el.dataset.id); break;
      case 'student-report': reportDialog(el.dataset.student); break;
      case 'export-csv': exportCSV(el.dataset.student ? db.attempts.filter(a => a.studentId === el.dataset.student && a.language === profileLanguage) : view === 'reports' ? selectedReportAttempts() : db.attempts); break;
      case 'export-session': exportCSV(sessionIds.map(id => db.attempts.find(a => a.id === id)).filter(Boolean)); break;
      case 'ranking': ranking(); break;
      case 'print': window.print(); break;
      case 'backup': await backup(); break;
      case 'restore': document.querySelector('#backupFile').click(); break;
      case 'confirm-restore': await confirmRestore(); break;
      case 'projector': await openProjector(); break;
      case 'help': help(); break;
      case 'listen': await listen(el.dataset.lesson); break;
      case 'stop-audio': stopAudio(); break;
      case 'audio-manager': await audioManager(el.dataset.lesson); break;
      case 'record-audio': await recordAudio(); break;
      case 'stop-recording': if (mediaRecorder?.state === 'recording') mediaRecorder.stop(); break;
      case 'import-audio': document.querySelector('#audioFile').click(); break;
      case 'check-update': await checkUpdate(); break;
      case 'apply-update': await applyUpdate(); break;
      case 'install-app':
        if (installPrompt) { await installPrompt.prompt(); await installPrompt.userChoice; installPrompt = null; }
        else showModal('I-install ang Web App', '<div class="stack"><p>Sa Chrome o Edge, buksan ang browser menu at piliin ang <strong>Install app</strong> o <strong>Add to Home Screen</strong>.</p><p>Sa iPhone o iPad, buksan sa Safari, pindutin ang Share at piliin ang Add to Home Screen.</p><p class="small muted">Kailangang mabuksan muna ang naka-host na app habang online. Hiwalay ang Windows installer na makukuha sa GitHub releases.</p></div>');
        break;
      case 'start-word-task': startWordTask(el.dataset.student, el.dataset.language); break;
    }
  } catch (error) { console.error('TAGASUBAYBAY action failed:', action, error.message); toast('Hindi natuloy ang hakbang: ' + error.message); }
});
document.addEventListener('submit', ev => {
  const form = ev.target; ev.preventDefault();
  if (form.id === 'studentReportForm') downloadStudentReport(form);
  if (form.id === 'setupForm') beginSession(form);
  if (form.id === 'classForm') saveClass(form);
  if (form.id === 'lessonForm') saveLesson(form);
  if (form.id === 'studentForm') {
    const fd = new FormData(form), c = db.classes.find(c => c.students.some(s => s.id === form.dataset.id)), s = c?.students.find(s => s.id === form.dataset.id), name = fd.get('name').trim();
    if (!s || !name) return toast('Ilagay ang pangalan.');
    if (c.students.some(x => x.id !== s.id && x.name.toLowerCase() === name.toLowerCase())) return toast('May kaparehong pangalan sa klase. Magdagdag ng gitnang pangalan para makilala ang mag-aaral.');
    s.name = name; s.avatar = fd.get('avatar'); persist(); modal.close(); render(); toast('Naka-save ang learner profile.');
  }
  if (form.id === 'settingsForm') {
    const fd = new FormData(form); db.school = fd.get('school').trim(); db.teacher = fd.get('teacher').trim();
    Object.assign(db.settings, { fontSize: Number(fd.get('fontSize')), wordFontSize: Number(fd.get('wordFontSize')), sound: fd.has('sound'), reducedMotion: fd.has('reducedMotion') });
    persist(); render(); toast('Naka-save ang settings.');
  }
});
document.addEventListener('input', ev => {
  if (['fontSize', 'wordFontSize'].includes(ev.target.id)) document.getElementById(ev.target.id + 'Value').value = ev.target.value + ' px';
  if (ev.target.id === 'customText') refreshSetup();
  if (ev.target.id === 'learnerSearch') { search = ev.target.value; render(); }
  if (ev.target.id === 'lessonSearch') { search = ev.target.value; render(); }
  if (ev.target.id.startsWith('review-')) { collectReview(); persist(); }
});
document.addEventListener('change', async ev => {
  const el = ev.target, id = el.id;
  if (id === 'classSelect') { db.settings.classId = el.value; reportStudent = ''; persist(); render(); }
  if (id === 'lessonLanguage') { lessonLanguage = el.value; render(); }
  if (id === 'lessonLevel') { lessonLevel = el.value; render(); }
  if (id === 'profilePassage') { profileLesson = el.value; render(); }
  if (id === 'reportLanguage') { reportLanguage = el.value; reportLesson = ''; render(); }
  if (id === 'reportMode') { reportMode = el.value; render(); }
  if (id === 'reportPeriod') { reportPeriod = el.value; render(); }
  if (id === 'reportLesson') { reportLesson = el.value; render(); }
  if (id === 'reportStudent') { reportStudent = el.value; render(); }
  if (id === 'errorType') errorType = el.value;
  if (el.form?.id === 'setupForm') {
    const form = el.form;
    if (id === 'setupClass') document.getElementById('setupStudents').innerHTML = studentChecks(db.classes.find(c => c.id === el.value));
    if (id === 'setupLanguage') {
      const lesson = preferredLesson(el.value, form.elements.pairing.value);
      form.elements.lessonId.innerHTML = setupLessonOptions(el.value, lesson?.id);
    }
    if (id === 'setupLesson') form.dataset.lessonChosen = 'true';
    if (id === 'setupMode') form.dataset.modeChosen = 'true';
    if (el.name === 'pairing') {
      form.elements.scoring.value = el.value === 'whole' ? 'passage' : 'words';
      if (!form.dataset.modeChosen) form.elements.mode.value = el.value === 'lines' ? 'practice' : 'assessment';
      if (!form.dataset.lessonChosen) {
        const lesson = preferredLesson(form.querySelector('#setupLanguage').value, el.value);
        if (lesson) form.elements.lessonId.value = lesson.id;
      }
    }
    form.elements.period.disabled = form.elements.mode.value === 'practice';
    refreshSetup();
  }
  if (id === 'review-status') {
    collectReview(); const a = db.active.attempt; a.status = el.value;
    if (a.status === 'completed') { a.lastWordIndex = wordsOf(a.text).length - 1; a.noWordsRead = false; }
    else { a.lastWordIndex = -1; a.noWordsRead = false; }
    persist(); render();
  }
  if (id === 'lastWordSelect') { collectReview(); const a = db.active.attempt; a.lastWordIndex = el.value === '' ? -1 : Number(el.value); a.noWordsRead = el.value === '-1'; persist(); render(); }
  if (id === 'review-assisted') { collectReview(); persist(); }
  if (id === 'backupFile') { await importBackup(el.files[0]); el.value = ''; }
  if (id === 'audioFile') {
    const file = el.files[0]; el.value = '';
    if (!file || file.size > 10 * 1024 * 1024 || !file.type.startsWith('audio/')) return toast('Pumili ng audio file na hanggang 10 MB.');
    try { await audioStore('put', audioLessonId, { id: audioLessonId, blob: file }); await audioManager(audioLessonId); toast('Naka-save ang lesson audio.'); } catch { toast('Hindi ma-save ang audio file.'); }
  }
});
function handleReadingCommand(command) {
  if (isProjector) {
    if (projectedTurn) channel?.postMessage({ type: 'word-command', to: projectedController, attemptId: projectedTurn.attemptId, position: projectedTurn.position, running: projectedTurn.running, command });
    return;
  }
  if (view !== 'reading' || db.active?.stage !== 'reading' || modal.open) return;
  if (command === 'toggle') {
    if (clockAnchor == null) startClock();
    else {
      updateClock();
      if (db.active.stage === 'reading') { pauseClock(); render(); }
    }
    return;
  }
  if (!Array.isArray(db.active.attempt.wordMarks)) return;
  if (command === 'undo') { if (undoLastWord(db.active.attempt)) { persist(); render(); } }
  else if (command === 'skip') skipDialog();
  else if (['correct', 'incorrect', 'missed'].includes(command)) scoreWord(command);
}

window.addEventListener('keydown', ev => {
  if (isProjector ? projectedTurn?.wordMode : view === 'reading' && Array.isArray(db.active?.attempt.wordMarks)) {
    if (modal.open || ev.ctrlKey || ev.altKey || ev.metaKey || document.activeElement?.matches('input, textarea, select, [contenteditable="true"]')) return;
    const command = ev.code === 'Space' || ev.key === ' ' ? 'toggle' : ({ ArrowLeft: 'correct', ArrowRight: 'incorrect', ArrowUp: 'missed', ArrowDown: 'skip', z: 'undo', Z: 'undo' })[ev.key];
    if (!command) return;
    ev.preventDefault();
    if (!ev.repeat) handleReadingCommand(command);
    return;
  }
  if (view !== 'reading' || modal.open || /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName) || ev.ctrlKey || ev.altKey || ev.metaKey || ev.repeat) return;
  const actions = { ArrowUp: 'quick-error', ArrowRight: 'finish-reading', ArrowDown: 'skip-reader', z: 'undo', Z: 'undo', s: 'self-correct', S: 'self-correct', r: 'reset-attempt', R: 'reset-attempt' };
  if (ev.code === 'Space') { ev.preventDefault(); document.querySelector('[data-action="toggle-clock"]')?.click(); }
  else if (ev.key === 'ArrowLeft') { ev.preventDefault(); pauseClock(); const id = db.active.completedIds.at(-1); if (id) attemptDetails(id); else toast('Ito ang unang mag-aaral sa sesyon.'); render(); }
  else if (actions[ev.key]) { ev.preventDefault(); document.querySelector(`[data-action="${actions[ev.key]}"]`)?.click(); }
});
window.addEventListener('beforeunload', () => { if (!isProjector && db) { pauseClock(); persist(); } });
window.addEventListener('beforeinstallprompt', ev => { ev.preventDefault(); installPrompt = ev; });
modal.addEventListener('cancel', ev => { if (mediaRecorder?.state === 'recording') { ev.preventDefault(); toast('Ihinto at i-save muna ang recording.'); } else stopAudio(); });
if (channel) channel.onmessage = ({ data: message }) => {
  if (isProjector && message?.type === 'reading' && (!projectorOwner || message.from === projectorOwner)) {
    projectedController = message.from; projectorPage(message.data);
  } else if (!isProjector && message?.type === 'request' && (!message.to || message.to === controllerId)) broadcast();
  else if (!isProjector && message?.type === 'word-command' && message.to === controllerId) {
    const a = db?.active?.attempt;
    if (a?.id === message.attemptId && a.wordMarks?.length === message.position && (clockAnchor != null) === message.running) handleReadingCommand(message.command);
  }
};

async function boot() {
  if (isProjector) { projectorPage(); channel?.postMessage({ type: 'request', to: projectorOwner }); setInterval(tickProjection, 100); return; }
  let loaded, recovered = false;
  try {
    if (native) { const result = await native.loadData(); loaded = result.data; recovered = result.recovered; }
    else { const raw = localStorage.getItem(KEY); loaded = raw ? JSON.parse(raw) : null; }
    if (loaded) {
      db = validateBackup(loaded); db.settings = { ...initialData().settings, ...db.settings };
      const sessions = [loaded.active, ...(Array.isArray(loaded.pausedSessions) ? loaded.pausedSessions : [])].filter(Boolean);
      db.pausedSessions = sessions.filter(s => s.attempt?.id && Array.isArray(s.queue) && s.config && ['reading', 'review'].includes(s.stage));
      if (sessions.length !== db.pausedSessions.length) recovered = true;
      if (loaded.active && db.pausedSessions[0] === loaded.active) loaded.active.interrupted = true;
      if (!db.lessons.some(lesson => lesson.id === ENGLISH_LINE_LESSON.id)) db.lessons.push(structuredClone(ENGLISH_LINE_LESSON));
    } else db = initialData();
  } catch (err) {
    root.innerHTML = `<div class="boot"><img src="./assets/book-crest.webp" width="112" height="61" alt=""><h1>Hindi mabuksan ang reading records</h1><p>${e(err.message)}</p><p class="muted">Nananatili ang dating data. Isara at buksan muli ang app; gamitin ang iyong backup kung kailangan.</p></div>`; return;
  }
  render();
  if (recovered) toast('Naibalik ang huling ligtas na kopya ng iyong records. Gumawa ng bagong backup.');
  timerId = setInterval(updateClock, 100);
  setInterval(() => { if (db.active && clockAnchor != null) { persist(); broadcast(); } }, 1000);
  if (native) native.onUpdate(info => {
    updateState = info;
    if (info.status === 'error') restarting = false;
    if (view !== 'settings') return;
    if (info.status === 'downloading') { const el = document.querySelector('#updateStatus'); if (el) el.textContent = updateMessage(); }
    else render();
  });
  if (!native && !qaMode && 'serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    try {
      swRegistration = await navigator.serviceWorker.register('./sw.js');
      const showWaiting = () => { if (swRegistration.waiting && navigator.serviceWorker.controller) { updateState = { status: 'available' }; if (view === 'settings') render(); } };
      swRegistration.addEventListener('updatefound', () => { const worker = swRegistration.installing; worker?.addEventListener('statechange', () => { if (worker.state === 'installed') showWaiting(); }); });
      showWaiting();
      let switching = false;
      navigator.serviceWorker.addEventListener('controllerchange', () => { if (applyingWebUpdate && !switching && !db.active) { switching = true; location.reload(); } });
    } catch { /* Browser-local operation remains available without install support. */ }
  }
}
boot();
