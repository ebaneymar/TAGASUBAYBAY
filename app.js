import { VERSION, uid, wordsOf, cleanWord, escape as e, fmtTime, nonReading, statusText, metrics, previousComparable, comparable, comprehension, addWordError, practiceWords, csv, validateBackup } from './core.js';
import { initialData } from './data.js';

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
let db, view = 'home', studentId = null, profileLanguage = 'Filipino', search = '', lessonLanguage = '', lessonLevel = '', reportLanguage = 'Filipino', reportMode = 'assessment', reportLesson = '', reportPeriod = '', reportStudent = '';
let clockAnchor = null, timerId, toastId, audioURL, mediaRecorder, recordedChunks = [], recordingStream, audioLessonId, profileLesson = '';
let wordTool = 'error', errorType = 'misread', undoStack = [], sessionIds = [], pageBeforeRun = 'home', installPrompt, swRegistration, saveChain = Promise.resolve(), updateState = null, audioDB, applyingWebUpdate = false;
const channel = typeof BroadcastChannel === 'function' ? new BroadcastChannel('tagasubaybay-projector-v1' + (qaMode ? '-qa' : '')) : null;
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
    saveChain = saveChain.then(() => native.saveData(value)).then(() => saved()).catch(() => saveFailed());
  } else {
    try { localStorage.setItem(KEY, JSON.stringify(value)); saved(); } catch { saveFailed(); }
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
  if (!a || db.active.stage !== 'reading') return;
  if (a.limitSeconds && a.elapsedMs >= a.limitSeconds * 1000) return toast('Naabot na ang itinakdang oras. Itala ang huling salitang nabasa.');
  a.started = true; db.active.interrupted = false; clockAnchor = performance.now(); persist(); render();
}
function showModal(title, content, actions = '') {
  modal.innerHTML = `<div class="dialog-head"><h2>${e(title)}</h2>${btn(icon('close'), 'close-modal', 'icon', 'aria-label="Isara"')}</div>${content}${actions}`;
  if (!modal.open) modal.showModal();
}
function nav(next) { if (db.active) pauseClock(); view = next; search = ''; render(); }
function heading(title, subtitle, action = '') { return `<div class="page-head"><div><p class="eyebrow">Reading coach · Teacher space</p><h1>${e(title)}</h1><p class="subhead">${e(subtitle)}</p></div>${action}</div>`; }
function layout(content) {
  const c = activeClass();
  const navs = [['home', 'home', 'Pangkalahatan'], ['learners', 'users', 'Mga Mag-aaral'], ['lessons', 'book', 'Mga Babasahin'], ['reports', 'chart', 'Mga Resulta'], ['settings', 'settings', 'Mga Setting']];
  root.innerHTML = `<div class="shell"><aside class="sidebar"><a href="#" class="brand" data-action="nav" data-view="home"><img src="./assets/icon.svg" alt=""><span><strong>TAGASUBAYBAY</strong><small>Bawat basa, may pag-unlad.</small></span></a><nav class="nav" aria-label="Pangunahing menu">${navs.map(([id, i, label]) => `<button type="button" data-action="nav" data-view="${id}" class="${view === id || id === 'learners' && view === 'profile' ? 'active' : ''}" ${view === id ? 'aria-current="page"' : ''}>${icon(i)}${label}</button>`).join('')}</nav><div class="side-note">${icon('leaf')}<strong>Munting hakbang,<br>malaking pag-unlad.</strong>Makinig, magbasa, at subukan muli. Bawat pagsasanay ay mahalaga.</div><div class="side-footer">TAGASUBAYBAY ${VERSION}<br>English &amp; Filipino</div></aside><div class="workspace"><header class="topbar"><div class="school"><span>${icon('book')}</span><div><strong>${e(db.school || 'Aking Paaralan')}</strong><small>${e(c?.name || 'Magdagdag ng klase')}</small></div></div><div class="top-actions"><span class="save-state">${icon('check')}<span id="saveLabel">Naka-save sa device</span></span>${btn(icon('screen'), 'projector', 'icon', 'aria-label="Buksan ang learner display" title="Learner display"')}<span class="teacher-avatar" title="Teacher">${e((db.teacher || 'T')[0].toUpperCase())}</span></div></header><main class="content">${content}</main></div></div>`;
  document.body.classList.toggle('reduce-motion', Boolean(db.settings.reducedMotion));
}
function render() {
  if (isProjector) return;
  const focus = document.activeElement?.id, caret = document.activeElement?.selectionStart;
  const pages = { home: dashboard, learners: learnersPage, lessons: lessonsPage, reports: reportsPage, settings: settingsPage, profile: profilePage, reading: readingPage, review: reviewPage, summary: summaryPage };
  layout((pages[view] || dashboard)());
  if (focus) { const el = document.getElementById(focus); if (el) { el.focus({ preventScroll: true }); if (typeof caret === 'number' && typeof el.setSelectionRange === 'function' && ['text', 'search'].includes(el.type)) el.setSelectionRange(caret, caret); } }
  if (view === 'reading') updateClock();
  broadcast();
}
function resumeBanner() {
  if (!db.active || ['reading', 'review'].includes(view)) return '';
  return `<div class="resume-banner"><span>${icon('clock')} May naka-save na sesyon para kay <strong>${e(db.active.attempt.studentName)}</strong>. Naka-pause ang orasan.</span>${btn('Ipagpatuloy', 'resume', 'small soft')}</div>`;
}
function dashboard() {
  const c = activeClass(), students = c?.students || [];
  const attempts = db.attempts.filter(a => a.classId === c?.id), reads = attempts.filter(a => !nonReading(a.status));
  const assessed = new Set(reads.filter(a => a.mode === 'assessment').map(a => a.studentId)).size;
  const words = new Set(students.flatMap(s => practiceWords(s.id, reads).map(w => w.word + w.language))).size;
  const recent = attempts.slice().reverse().slice(0, 4);
  return `${heading('Tara, magbasa tayo!', 'Kilalanin ang bawat mambabasa. Subaybayan ang bawat pag-unlad.', btn(`${icon('play')} Simulan ang Pagbasa`, 'setup', 'primary'))}${resumeBanner()}
  <section class="hero"><div class="hero-copy"><p class="eyebrow">A little practice. A brighter reader.</p><h2>Isang kuwento ngayon.<br>Mas mahusay na pagbasa bukas.</h2><p>English at Filipino reading practice, may orasan, tala ng mali, at sariling progress ng bawat bata.</p><div class="row">${btn(`${icon('play')} Magbasa na`, 'setup', 'primary')}${btn('Pumili ng babasahin', 'nav', '', 'data-view="lessons"')}</div></div><img class="hero-art" src="./assets/reading-garden.svg" alt="Masayang kuwago na nagbabasa ng aklat sa hardin"></section>
  <div class="stats">${stat(students.length, 'Mga mag-aaral', 'Sa napiling klase', 'users')}${stat(assessed, 'May assessment', `${students.length ? Math.round(assessed / students.length * 100) : 0}% ng klase`, 'check', 'blue')}${stat(reads.length, 'Reading attempts', 'Practice at assessment', 'book', 'gold')}${stat(words, 'Salitang babalikan', 'Mula sa naitalang mali', 'target', 'peach')}</div>
  <div class="grid-2"><section class="card"><div class="card-head"><div><h2>Ang aking klase</h2><p>Piliin ang mag-aaral para makita ang kanyang progress.</p></div>${btn('Lahat', 'nav', 'link small', 'data-view="learners"')}</div>${c ? `<div class="row between" style="margin-bottom:10px"><select id="classSelect" aria-label="Piliin ang klase">${db.classes.map(x => `<option value="${e(x.id)}"${x.id === c.id ? ' selected' : ''}>${e(x.name)}</option>`).join('')}</select>${pill('Grade ' + c.grade, 'green')}</div>` : ''}${students.length ? students.slice(0, 4).map(s => {
    const r = attempts.filter(a => a.studentId === s.id && !nonReading(a.status));
    return `<div class="list-row">${avatar(s)}<div class="grow"><strong>${e(s.name)}</strong><small>${r.length ? r.length + ' reading attempts' : 'Handa na para sa unang pagbasa'}</small></div>${btn('Tingnan', 'profile', 'small', `data-id="${e(s.id)}"`)}</div>`;
  }).join('') : empty('Simulan sa iyong klase', 'Magdagdag ng mga pangalan bago magsimula.', btn('Magdagdag ng klase', 'edit-class', 'soft'))}</section>
  <section class="card"><div class="card-head"><div><h2>Huling mga pagbasa</h2><p>Ang pinakahuling naitalang reading sessions.</p></div>${icon('clock')}</div>${recent.length ? recent.map(a => `<div class="list-row"><span class="stat-icon ${a.language === 'English' ? 'blue' : ''}">${icon('book')}</span><div class="grow"><strong>${e(a.studentName)}</strong><small>${e(a.lessonTitle)} · ${e(a.language)}</small><small>${dateLabel(a.date)} · ${statusText(a.status)}</small></div><strong class="num">${metrics(a).accuracy == null ? '—' : number(metrics(a).accuracy) + '%'}</strong></div>`).join('') : empty('Dito magsisimula ang progress', 'Kapag na-save mo ang unang pagbasa, makikita mo rito ang resulta.', btn('Simulan ang unang pagbasa', 'setup', 'soft'))}</section></div>
  <section class="section-gap"><div class="card-head"><div><h2>Mga babasahing puwedeng simulan</h2><p class="muted small">Sariling practice stories. Maaari mong idagdag ang iyong assessment passages.</p></div>${btn('Lahat ng babasahin', 'nav', 'link small', 'data-view="lessons"')}</div><div class="lesson-grid">${db.lessons.filter(l => l.level === 'Kuwento').slice(0, 3).map(lessonCard).join('')}</div></section>`;
}
function learnersPage() {
  const c = activeClass(), students = (c?.students || []).filter(s => s.name.toLowerCase().includes(search.toLowerCase()));
  return `${heading('Mga Mag-aaral', 'Isang sariling tala ng pagbasa para sa bawat bata.', btn(`${icon('plus')} Klase at mga Pangalan`, 'edit-class', 'primary', `data-id="${e(c?.id || '')}"`))}${resumeBanner()}<div class="toolbar"><input type="search" id="learnerSearch" class="search" placeholder="Hanapin ang mag-aaral…" value="${e(search)}" aria-label="Hanapin ang mag-aaral"><select id="classSelect" aria-label="Piliin ang klase">${db.classes.map(x => `<option value="${e(x.id)}"${x.id === c?.id ? ' selected' : ''}>${e(x.name)}</option>`).join('')}</select>${btn(`${icon('plus')} Bagong klase`, 'edit-class')}</div>
  <div class="card"><div class="table-wrap"><table><thead><tr><th>Mag-aaral</th><th>Filipino · huling assessment</th><th>English · huling assessment</th><th>Mga pagtatangka</th><th></th></tr></thead><tbody>${students.map(s => {
    const attempts = db.attempts.filter(a => a.studentId === s.id), last = lang => attempts.filter(a => a.language === lang && a.mode === 'assessment' && !nonReading(a.status)).at(-1);
    const cell = a => a ? `<strong>${number(metrics(a).accuracy)}% tama</strong><div class="muted small">${number(metrics(a).wcpm, 1)} CWPM · ${dateLabel(a.date)}</div>` : '<span class="muted">Hindi pa nasuri</span>';
    return `<tr><td><div class="row">${avatar(s)}<strong>${e(s.name)}</strong></div></td><td>${cell(last('Filipino'))}</td><td>${cell(last('English'))}</td><td>${attempts.filter(a => !nonReading(a.status)).length}</td><td>${btn('Progress', 'profile', 'small', `data-id="${e(s.id)}"`)}</td></tr>`;
  }).join('')}</tbody></table></div>${students.length ? '' : empty('Walang mag-aaral na nakita', 'Magdagdag ng pangalan o baguhin ang iyong paghahanap.')}</div><p class="small muted section-gap">Ang English at Filipino ay may magkahiwalay na tala. Ang assessment at practice attempts ay hiwalay din.</p>`;
}
function lessonCard(l) {
  return `<article class="lesson"><div class="lesson-visual ${e(l.color || 'mint')}"><span class="lesson-type">${e(l.language)} · ${e(l.level)}</span>${icon(l.level === 'Kuwento' ? 'book' : 'spark')}</div><div class="lesson-body"><h3>${e(l.title)}</h3><p>${wordsOf(l.text).length} ${l.level === 'Pantig' ? 'items' : 'salita'} · ${l.questions.length} tanong</p><p>${e(l.skill || 'Reading practice')}</p><div class="row">${btn(`${icon('play')} Gamitin`, 'setup', 'soft small', `data-lesson="${e(l.id)}"`)}${btn(icon('edit'), 'edit-lesson', 'small icon', `data-id="${e(l.id)}" aria-label="I-edit ang ${e(l.title)}"`)}</div></div></article>`;
}
function lessonsPage() {
  const lessons = db.lessons.filter(l => (!lessonLanguage || l.language === lessonLanguage) && (!lessonLevel || l.level === lessonLevel) && (!search || (l.title + ' ' + l.text).toLowerCase().includes(search.toLowerCase())));
  return `${heading('Mga Babasahin', 'Mga salita, pangungusap, at kuwentong akma sa iyong klase.', btn(`${icon('plus')} Bagong Babasahin`, 'edit-lesson', 'primary'))}<div class="toolbar"><input type="search" class="search" id="lessonSearch" value="${e(search)}" placeholder="Hanapin ang kuwento o salita…" aria-label="Hanapin ang babasahin"><select id="lessonLanguage" aria-label="Wika"><option value="">Lahat ng wika</option>${languageOptions(lessonLanguage)}</select><select id="lessonLevel" aria-label="Uri ng babasahin"><option value="">Lahat ng uri</option>${['Pantig', 'Salita', 'Pangungusap', 'Kuwento'].map(x => `<option${x === lessonLevel ? ' selected' : ''}>${x}</option>`).join('')}</select></div><div class="lesson-grid">${lessons.map(lessonCard).join('')}</div>${lessons.length ? '' : empty('Walang babasahing nakita', 'Subukan ang ibang filter o magdagdag ng sariling babasahin.')}
  <div class="note section-gap">${icon('info')} Ang mga kasamang kuwento ay para sa practice. Para sa assessment, idagdag ang passage at questions mula sa iyong ginagamit na tool at itala ang tool/version. Walang awtomatikong opisyal na CRLA classification.</div>`;
}
function profilePage() {
  const s = studentById(studentId); if (!s) return learnersPage();
  const attempts = db.attempts.filter(a => a.studentId === s.id && a.language === profileLanguage);
  const assessments = attempts.filter(a => a.mode === 'assessment' && !nonReading(a.status));
  const last = assessments.at(-1), m = last ? metrics(last) : null, previous = last && previousComparable(last, assessments);
  const byPassage = [...new Map(assessments.map(a => [JSON.stringify([a.text, a.limitSeconds, a.assisted, a.level, a.toolVersion]), a])).values()];
  let selected = byPassage.find(a => a.id === profileLesson) || last;
  const series = selected ? assessments.filter(a => comparable(a, selected)).slice(-12) : [];
  const words = practiceWords(s.id, attempts).filter(w => w.language === profileLanguage);
  return `${heading('Progress ng Mag-aaral', 'Nakikita ang bawat pagbabago sa kanyang pagbasa.', btn(`${icon('play')} Bagong Pagbasa`, 'setup', 'primary', `data-student="${e(s.id)}" data-language="${profileLanguage}"`))}<div class="profile-hero">${avatar(s)}<div><h1>${e(s.name)}</h1><p class="subhead">${e(s.className)}</p></div>${btn(icon('edit'), 'edit-student', 'icon small', `data-id="${e(s.id)}" aria-label="I-edit ang mag-aaral"`)}</div><div class="tabs">${['Filipino', 'English'].map(x => `<button data-action="profile-language" data-language="${x}" class="${x === profileLanguage ? 'active' : ''}">${x}</button>`).join('')}</div>
  <div class="stats">${stat(m ? number(m.accuracy) + '%' : '—', 'Katumpakan sa nabasa', 'Huling assessment', 'target')}${stat(m ? number(m.wcpm, 1) : '—', 'Correct words / minute', 'Huling assessment', 'clock', 'blue')}${stat(last ? comprehension(last).correct + '/' + comprehension(last).asked : '—', 'Pag-unawa', 'Tamang sagot / naitanong', 'book', 'gold')}${stat(attempts.filter(a => !nonReading(a.status)).length, 'Reading attempts', profileLanguage + ' lamang', 'chart', 'peach')}</div>
  <div class="grid-2"><section class="card"><div class="card-head"><div><h2>Pag-unlad sa pagbasa</h2><p>Correct words per minute · assessment lamang</p></div></div>${byPassage.length ? `<div class="field"><label for="profilePassage">Magkatulad na passage at kondisyon</label><select id="profilePassage">${byPassage.map(a => `<option value="${e(a.id)}"${a.id === selected?.id ? ' selected' : ''}>${e(a.lessonTitle)} · ${a.limitSeconds ? a.limitSeconds + 's' : 'walang limit'}${a.assisted ? ' · may tulong' : ''}</option>`).join('')}</select></div>` : ''}${series.length ? chart(series) : empty('Wala pang assessment', 'Magsagawa ng unang assessment sa wikang ito.')}${previous && m?.wcpm != null && metrics(previous).wcpm != null ? `<div class="comparison"><strong>${m.wcpm - metrics(previous).wcpm >= 0 ? '+' : ''}${number(m.wcpm - metrics(previous).wcpm, 1)} CWPM</strong><span>Mula sa naunang pagbasa ng parehong passage, mode, tulong, at limitasyon ng oras.</span></div>` : '<p class="small muted">Kapag may dalawang magkatulad na assessment, makikita ang pagbabago sa bilis at katumpakan.</p>'}</section>
  <section class="card"><div class="card-head"><div><h2>Mga salitang babalikan</h2><p>Mga salitang minarkahang mali sa wikang ito.</p></div>${icon('target')}</div>${words.length ? `<div class="word-bank">${words.slice(0, 18).map(w => `<span>${e(w.word)}<small>${w.count}×</small></span>`).join('')}</div><div class="section-gap">${btn(`${icon('play')} Sanayin ang mga salitang ito`, 'practice-bank', 'soft', `data-student="${e(s.id)}"`)}</div>` : empty('Wala pang salitang nakatala', 'Markahan ang mismong salita habang nagbabasa para mabuo ang practice list.')}</section></div>
  <section class="card section-gap"><div class="card-head"><div><h2>Reading history · ${profileLanguage}</h2><p>Kasama ang oras, errors, coverage, pag-unawa, at teacher profile.</p></div>${btn(`${icon('download')} CSV`, 'export-csv', 'small', `data-student="${e(s.id)}"`)}</div>${historyTable(attempts.slice().reverse())}</section>
  <section class="card section-gap"><div class="card-head"><h2>Maliliit na tagumpay</h2></div><div class="badge-grid">${badgeCards(attempts)}</div><p class="badges-note">Nakabatay sa na-save na attempts. Ang mga badge ay para sa paghikayat at practice.</p></section>`;
}
function chart(attempts) {
  const points = attempts.map(a => ({ a, m: metrics(a) })).filter(x => x.m.wcpm != null);
  if (!points.length) return empty('Wala pang reading rate', 'Mag-save ng timed reading attempt para maitala ang CWPM.');
  const max = Math.max(20, Math.ceil(Math.max(...points.map(x => x.m.wcpm)) / 20) * 20), left = 42, right = 570, top = 18, bottom = 142;
  const x = i => points.length === 1 ? (left + right) / 2 : left + i * (right - left) / (points.length - 1), y = v => bottom - v / max * (bottom - top);
  return `<svg class="chart" viewBox="0 0 600 185" role="img" aria-label="CWPM ng ${points.length} magkatulad na assessment"><title>Reading rate sa parehong passage at kondisyon</title>${[0, .5, 1].map(r => `<line x1="${left}" x2="${right}" y1="${y(r * max)}" y2="${y(r * max)}"/><text x="30" y="${y(r * max) + 4}" text-anchor="end">${Math.round(r * max)}</text>`).join('')}<polyline points="${points.map((p, i) => `${x(i)},${y(p.m.wcpm)}`).join(' ')}"/>${points.map((p, i) => `<circle cx="${x(i)}" cy="${y(p.m.wcpm)}" r="5"><title>${dateLabel(p.a.date)}: ${number(p.m.wcpm, 1)} CWPM, ${number(p.m.accuracy)}% tama</title></circle>${i === 0 || i === points.length - 1 || points.length < 6 ? `<text x="${x(i)}" y="169" text-anchor="middle">${new Intl.DateTimeFormat('en-PH', { month: 'short', day: 'numeric', timeZone: 'Asia/Manila' }).format(new Date(p.a.date))}</text>` : ''}`).join('')}</svg>`;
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
function settingsPage() {
  return `${heading('Mga Setting', 'Ihanda ang iyong app, classroom data, at mga update.')}<div class="grid-even"><div class="stack"><section class="card"><div class="card-head"><h2>Paaralan at display</h2></div><form id="settingsForm"><div class="field"><label for="schoolName">Pangalan ng paaralan</label><input id="schoolName" name="school" value="${e(db.school)}" maxlength="200"></div><div class="field"><label for="teacherName">Pangalan ng guro</label><input id="teacherName" name="teacher" value="${e(db.teacher)}" maxlength="150"></div><div class="field"><label for="fontSize">Laki ng titik sa pagbasa</label><input type="range" id="fontSize" name="fontSize" min="24" max="64" step="2" value="${db.settings.fontSize}"><small>${db.settings.fontSize}px · maaari ring baguhin habang nagbabasa</small></div><label class="check-row"><input type="checkbox" name="showProjectorTimer"${db.settings.showProjectorTimer ? ' checked' : ''}> Ipakita ang oras sa learner display</label><label class="check-row"><input type="checkbox" name="sound"${db.settings.sound ? ' checked' : ''}> Maikling tunog pagkatapos ng practice</label><label class="check-row"><input type="checkbox" name="reducedMotion"${db.settings.reducedMotion ? ' checked' : ''}> Bawasan ang animation</label><button type="submit" class="btn primary section-gap">${icon('save')} I-save ang settings</button></form></section>
  <section class="card"><div class="card-head"><h2>Data backup at paglipat</h2>${icon('shield')}</div><p class="small muted">Naka-save ang mga learner record sa device na ito. Gumawa ng backup para mailipat sa ibang laptop o maibalik ang iyong records.</p><div class="row section-gap">${btn(`${icon('download')} Gumawa ng Backup`, 'backup', 'soft')}${btn(`${icon('upload')} Ibalik ang Backup`, 'restore')}</div><p class="small muted section-gap">Kasama sa backup ang mga klase, passages, reading history, at naka-save na lesson audio. Hindi kasama ang kasalukuyang hindi pa na-save na attempt.</p></section></div>
  <div class="stack"><section class="card"><div class="card-head"><div><h2>App at GitHub updates</h2><p>TAGASUBAYBAY ${VERSION}</p></div><img src="./assets/icon.svg" width="48" height="48" alt=""></div><p class="small muted">${native ? 'Windows desktop app. Kasama ang offline reading at hiwalay na data folder para manatili ang records kapag nag-update.' : 'Puwedeng gamitin sa browser at i-install sa mga suportadong device. I-download muna ang app habang online para sa offline use.'}</p><div class="row section-gap">${btn(`${icon('refresh')} Check for Updates`, 'check-update', 'primary')}${!native ? btn(`${icon('download')} Install App`, 'install-app') : ''}${native && updateState?.status === 'available' ? btn('Download Update', 'download-update', 'soft') : ''}${native && updateState?.status === 'downloaded' ? btn('I-install at Buksan Muli', 'apply-update', 'soft') : ''}</div><div class="update-status" id="updateStatus" role="status">${e(updateMessage())}</div><div class="note section-gap">Ang app update ay hiwalay sa classroom records. Panatilihin ang backup kapag maglilipat sa ibang computer.</div></section>
  <section class="card"><div class="card-head"><h2>Pagbasa at assessment</h2></div><p class="small muted">Ang tracker ay para sa English at Filipino practice at teacher-led assessment. Maaari mong gamitin ang iyong sariling passages, tanong, at tool/version.</p><div class="note blue section-gap">Ang reading profile ay itinatala ng guro mula sa ginagamit na scoresheet. Hindi awtomatikong naglalagay ng opisyal na CRLA level ang app.</div><div class="row section-gap">${btn('Gabay sa paggamit', 'help')}${btn('Buksan ang learner display', 'projector')}</div></section></div></div>`;
}

function setupDialog(options = {}) {
  if (db.active) return showModal('May kasalukuyang sesyon', '<p class="muted">Ipagpatuloy o tapusin ang naka-save na sesyon bago magsimula ng bago.</p>', `<div class="dialog-actions">${btn('Ipagpatuloy', 'resume', 'primary')}${btn('Isara', 'close-modal')}</div>`);
  const c = options.student ? db.classes.find(c => c.students.some(s => s.id === options.student)) || activeClass() : activeClass();
  if (!c?.students.length) return toast('Magdagdag muna ng mag-aaral sa iyong klase.');
  const lesson = db.lessons.find(l => l.id === options.lesson) || db.lessons.find(l => l.language === options.language && l.level === 'Kuwento') || db.lessons.find(l => l.level === 'Kuwento') || db.lessons[0];
  if (!lesson) return toast('Magdagdag muna ng babasahin.');
  showModal('Ihanda ang Pagbasa', `<form id="setupForm"><div class="grid-even"><div class="field"><label for="setupClass">Klase</label><select id="setupClass" name="classId">${db.classes.map(x => `<option value="${e(x.id)}"${x.id === c.id ? ' selected' : ''}>${e(x.name)}</option>`).join('')}</select></div><div class="field"><label for="setupMode">Uri ng sesyon</label><select id="setupMode" name="mode"><option value="assessment">Assessment · sariling pagbasa</option><option value="practice"${options.practice ? ' selected' : ''}>Practice · puwedeng may tulong</option></select></div></div><div class="grid-even"><div class="field"><label for="setupLanguage">Wika</label><select id="setupLanguage">${languageOptions(lesson.language)}</select></div><div class="field"><label for="setupLesson">Babasahin</label><select id="setupLesson" name="lessonId">${db.lessons.filter(l => l.language === lesson.language).map(l => `<option value="${e(l.id)}"${l.id === lesson.id ? ' selected' : ''}>${e(l.title)}</option>`).join('')}</select></div></div><div class="grid-even"><div class="field"><label for="setupPeriod">Assessment period</label><select id="setupPeriod" name="period"><option>Monitoring</option><option>BoSY</option><option>MoSY</option><option>EoSY</option></select></div><div class="field"><label for="setupLimit">Hangganan ng orasan</label><select id="setupLimit" name="limitSeconds"><option value="0" selected>Stopwatch · walang limit</option><option value="60">60 segundo</option><option value="120">120 segundo</option><option value="180">180 segundo</option></select><small>Bilang pataas. Humihinto sa napiling limit.</small></div></div><div class="field"><label for="setupTool">Tool / version o pangalan ng activity (opsyonal)</label><input id="setupTool" name="toolVersion" placeholder="Hal. CRLA Grade 2 Filipino · bersyon ng inyong paaralan" maxlength="200"></div><div class="field"><label for="setupPairing">Paraan ng pagbasa</label><select id="setupPairing" name="pairing"><option value="whole">Parehong buong passage para sa bawat mag-aaral</option><option value="lines">Videoke style · isang linya bawat mag-aaral</option></select></div><div class="field"><div class="row between"><span class="field-label">Sino ang babasa?</span>${btn('Piliin lahat', 'select-all-students', 'link small')}</div><div id="setupStudents" class="checklist">${studentChecks(c, options.student)}</div></div><div class="note blue">↑ Itala ang mali · → Tapos na · ↓ Absent / hindi nakabasa · Space Simula / pause. Puwedeng i-tap ang mismong salita upang markahan ang error.</div><div class="dialog-actions">${btn('Bumalik', 'close-modal')}<button class="btn primary" type="submit">${icon('play')} Ihanda ang unang mag-aaral</button></div></form>`);
}
function studentChecks(c, selected) { return c.students.map(s => `<label class="check-row"><input type="checkbox" name="students" value="${e(s.id)}"${!selected || selected === s.id ? ' checked' : ''}>${e(s.name)}</label>`).join(''); }
function beginSession(form) {
  const fd = new FormData(form), c = db.classes.find(x => x.id === fd.get('classId')), lesson = db.lessons.find(x => x.id === fd.get('lessonId'));
  const selected = fd.getAll('students'); if (!selected.length) return toast('Pumili ng kahit isang mag-aaral.');
  if (!lesson || !c) return toast('Pumili ng wastong klase at babasahin.');
  const lines = lesson.text.split(/\n+/).map(x => x.trim()).filter(Boolean), oneLine = fd.get('pairing') === 'lines';
  const queue = selected.map((id, i) => {
    const student = c.students.find(s => s.id === id);
    return { studentId: id, studentName: student.name, classId: c.id, lessonId: lesson.id, lessonTitle: lesson.title, text: oneLine ? lines[i % lines.length] : lesson.text, language: lesson.language, level: oneLine ? 'Pangungusap' : lesson.level, questions: oneLine ? [] : structuredClone(lesson.questions) };
  });
  db.settings.classId = c.id; db.active = { queue, index: 0, stage: 'reading', config: { mode: fd.get('mode'), period: fd.get('period'), limitSeconds: Number(fd.get('limitSeconds')), toolVersion: fd.get('toolVersion').trim(), pairing: oneLine ? 'lines' : 'whole' }, completedIds: [] };
  sessionIds = []; pageBeforeRun = view; loadQueueAttempt(); modal.close(); view = 'reading'; persist(); render();
}
function loadQueueAttempt() {
  const active = db.active, entry = active.queue[active.index];
  active.attempt = { ...entry, ...active.config, id: uid(), date: new Date().toISOString(), elapsedMs: 0, errors: [], answers: entry.questions.map(() => null), status: 'unfinished', lastWordIndex: -1, cursor: -1, started: false, assisted: false, notes: '', teacherProfile: '', task1: '', task2: '', expression: '', noWordsRead: false };
  active.stage = 'reading'; undoStack = []; clockAnchor = null; wordTool = 'error';
}
function readingPage() {
  if (!db.active) { view = 'home'; return dashboard(); }
  const { attempt: a, queue, index } = db.active, s = studentById(a.studentId), total = wordsOf(a.text).length;
  const temp = { ...a, status: 'completed' }, m = metrics(temp), isPractice = a.mode === 'practice';
  return `<div class="reading-header row between"><div class="reading-title">${avatar(s)}<div><p class="eyebrow">${e(a.language)} · ${isPractice ? 'Practice' : e(a.period) + ' Assessment'}</p><h1>${e(a.studentName)}</h1><p class="muted small">Mag-aaral ${index + 1} sa ${queue.length} · ${e(a.lessonTitle)}</p></div></div><div class="row">${btn(`${icon('screen')} Learner display`, 'projector', 'small')}${btn('I-save at bumalik', 'leave-reading', 'small')}</div></div>
  ${db.active.interrupted ? '<div class="note gold" style="margin-bottom:16px">Naibalik ang iyong sesyon. Naka-pause ang oras; pindutin ang Ipagpatuloy kapag handa na.</div>' : ''}
  <div class="reading-layout"><div><section class="reader-card"><div class="reader-top"><h2>${e(a.lessonTitle)}</h2><div class="row">${pill(total + (a.level === 'Pantig' ? ' items' : ' salita'), 'green')}${btn('A−', 'font-down', 'icon small', 'aria-label="Paliitin ang titik"')}${btn('A+', 'font-up', 'icon small', 'aria-label="Palakihin ang titik"')}</div></div><div id="readingText" class="reading-text ${['Salita', 'Pantig'].includes(a.level) ? 'words' : ''}" style="--reading-font:${db.settings.fontSize}px">${wordMarkup(a)}</div><div class="reader-footer"><span><i class="swatch red"></i>Maling salita</span><span><i class="swatch blue"></i>Gabay sa binabasa</span><span><i class="swatch gold"></i>Huling salitang nabasa</span></div></section>
  <div class="scoring-tools" role="group" aria-label="Paraan ng pagmarka">${btn(`${icon('edit')} Markahan ang mali`, 'word-tool', wordTool === 'error' ? 'selected' : '', 'data-tool="error"')}${btn(`${icon('target')} Sundan ang binabasa`, 'word-tool', wordTool === 'guide' ? 'selected' : '', 'data-tool="guide"')}${btn(`${icon('flag')} Huling salita`, 'word-tool', wordTool === 'last' ? 'selected' : '', 'data-tool="last"')}<select id="errorType" aria-label="Uri ng error">${[['misread', 'Maling bigkas / substitution'], ['omission', 'Nilaktawang salita'], ['supplied', 'Sinabi ng guro']].map(([v, t]) => `<option value="${v}"${v === errorType ? ' selected' : ''}>${t}</option>`).join('')}</select></div>
  <div class="note small">${wordTool === 'error' ? 'I-tap ang mismong salitang mali. Kung may error na naitala gamit ang ↑, ikakabit ito sa salita upang hindi madoble ang bilang.' : wordTool === 'last' ? 'I-tap ang huling salitang nabasa. Mahalaga ito kapag hindi natapos ang passage sa itinakdang oras.' : 'I-tap ang kasalukuyang salita upang sundan ng learner display ang pagbasa. Ang guro ang kumokontrol sa gabay.'}</div>
  ${a.errors.length ? `<section class="card section-gap"><div class="card-head"><h3>Mga naitalang error</h3><span class="muted small">${a.errors.filter(x => !x.corrected && x.index == null).length} hindi pa nakakabit sa salita</span></div><div class="row">${a.errors.map(x => `<span class="error-chip" style="${x.corrected ? 'background:#eaf6ee;color:#378258;border-color:#c8e6d1' : ''}">${e(x.index == null ? 'Hindi tinukoy na salita' : wordsOf(a.text)[x.index])}${x.corrected ? ' · self-corrected' : ''}${btn('SC', 'correct-error', 'link small', `data-id="${e(x.id)}" aria-label="Markahang self-corrected ang error" ${x.corrected ? 'disabled' : ''}`)}</span>`).join('')}</div></section>` : ''}
  ${isPractice ? `<section class="card section-gap"><div class="card-head"><div><h3>Makinig at subukan muli</h3><p>Model reading para sa practice. Walang model audio sa assessment.</p></div></div><div class="row">${btn(`${icon('volume')} Pakinggan`, 'listen', 'soft', `data-lesson="${e(a.lessonId)}"`)}${btn('Ihinto ang audio', 'stop-audio')}${btn(`${icon('mic')} Lesson audio`, 'audio-manager', '', `data-lesson="${e(a.lessonId)}"`)}</div></section>` : ''}</div>
  <aside class="reading-side"><section class="card timer-panel"><div class="timer-label">Reading stopwatch</div><div class="timer ${clockAnchor != null ? 'running' : ''}" id="timerDisplay">${fmtTime(currentMs())}</div><p class="timer-sub" id="timerHint">${a.limitSeconds ? 'Limit: ' + a.limitSeconds + ' segundo' : 'Walang limitasyon sa oras'}</p>${btn(`${icon(clockAnchor != null ? 'pause' : 'play')} ${clockAnchor != null ? 'I-pause' : a.started ? 'Ipagpatuloy' : 'Simulan'}`, 'toggle-clock', 'primary', 'id="startPauseButton"')}<div class="timer-mini"><div><strong class="error-number" id="errorCount">${m.errors}</strong><label>Reading errors</label></div><div><strong id="selfCorrectCount">${m.selfCorrections}</strong><label>Self-corrected</label></div></div></section>
  <section class="card"><div class="card-head"><h3>Teacher controls</h3></div><div class="action-stack">${btn(`${icon('plus')} Maling salita <kbd class="shortcut">↑</kbd>`, 'quick-error', 'danger')}${btn(`${icon('undo')} Undo huling marka <kbd class="shortcut">Z</kbd>`, 'undo')}${btn(`${icon('check')} Self-corrected <kbd class="shortcut">S</kbd>`, 'self-correct')}${btn(`${icon('check')} Natapos basahin <kbd class="shortcut">→</kbd>`, 'finish-reading', 'soft')}${btn(`${icon('clock')} Itigil / hindi natapos`, 'unfinished')}${btn(`${icon('flag')} Absent / hindi nakabasa <kbd class="shortcut">↓</kbd>`, 'skip-reader')}${btn(`${icon('refresh')} Ulitin ang attempt <kbd class="shortcut">R</kbd>`, 'reset-attempt')}</div></section>
  <section class="card queue-card"><div class="card-head"><h3>Pagkakasunod-sunod</h3></div>${queue.slice(Math.max(0, index - 1), index + 5).map((q, i) => { const qi = Math.max(0, index - 1) + i; return `<div class="queue-item ${qi === index ? 'current' : qi < index ? 'done' : ''}"><span class="queue-dot">${qi < index ? '✓' : qi + 1}</span>${e(q.studentName)}</div>`; }).join('')}</section></aside></div>`;
}
function wordMarkup(a) {
  let i = 0; const total = wordsOf(a.text).length;
  const word = value => { const index = i++; return `<button type="button" class="word ${a.errors.some(x => x.index === index && !x.corrected) ? 'mistake' : a.errors.some(x => x.index === index && x.corrected) ? 'corrected' : ''} ${a.cursor === index ? 'cursor' : ''} ${a.lastWordIndex === index ? 'last-word' : ''}" data-action="word" data-index="${index}" aria-label="Salita ${index + 1}: ${e(value)}">${e(value)}</button>`; };
  if (['Salita', 'Pantig'].includes(a.level)) return wordsOf(a.text).map(word).join('');
  return a.text.trim().split(/\n+/).map(p => `<p>${wordsOf(p).map(word).join(' ')}</p>`).join('');
}
function updateClock() {
  const a = db.active?.attempt; if (!a) return;
  const elapsed = currentMs(), el = document.querySelector('#timerDisplay');
  if (el) { el.textContent = fmtTime(elapsed); el.classList.toggle('running', clockAnchor != null); }
  if (clockAnchor != null && a.limitSeconds && elapsed >= a.limitSeconds * 1000) {
    a.elapsedMs = a.limitSeconds * 1000; clockAnchor = null; a.status = 'unfinished';
    db.active.stage = 'review'; view = 'review'; persist(); render(); toast('Naabot ang limitasyon ng oras. Itala ang huling salitang nabasa.');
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
function finishReading(status) {
  const a = db.active?.attempt; if (!a) return;
  if (!a.started) return toast('Simulan muna ang orasan bago itala ang resulta.');
  pauseClock(); stopAudio(); a.status = status;
  if (status === 'completed') a.lastWordIndex = wordsOf(a.text).length - 1;
  db.active.stage = 'review'; view = 'review'; persist(); render();
}

function collectReview() {
  if (view !== 'review' || !db.active) return;
  const a = db.active.attempt;
  for (const name of ['notes', 'teacherProfile', 'task1', 'task2', 'expression']) { const el = document.getElementById('review-' + name); if (el) a[name] = el.value; }
  const assisted = document.querySelector('#review-assisted'); if (assisted) a.assisted = assisted.checked;
}
function reviewPage() {
  if (!db.active) { view = 'home'; return dashboard(); }
  const a = db.active.attempt, m = metrics(a), words = wordsOf(a.text), noRead = nonReading(a.status), q = comprehension(a);
  return `${heading('Itala ang Resulta', a.studentName + ' · ' + a.language + ' · ' + a.lessonTitle, noRead ? '' : btn('Bumalik sa pagbasa', 'back-reading'))}
  <div class="grid-2"><div class="stack"><section class="card"><div class="card-head"><div><h2>Reading record</h2><p>${dateLabel(a.date)} · ${timeLabel(a.date)} · ${a.mode === 'assessment' ? e(a.period) : 'Practice'}</p></div>${pill(statusText(a.status), noRead ? '' : a.status === 'completed' ? 'green' : 'gold')}</div>
  ${noRead ? '<div class="note">Walang reading score o oras na ibibigay sa record na ito. Nakahiwalay ito sa reading attempts at progress.</div>' : `<div class="grid-even"><div class="field"><label for="review-status">Resulta ng pagbasa</label><select id="review-status"><option value="completed"${a.status === 'completed' ? ' selected' : ''}>Natapos ang buong passage</option><option value="unfinished"${a.status === 'unfinished' ? ' selected' : ''}>Hindi natapos ang passage</option></select></div><div class="field"><label for="lastWordSelect">Huling salitang nabasa</label><select id="lastWordSelect"${a.status === 'completed' ? ' disabled' : ''}><option value=""${a.lastWordIndex < 0 && !a.noWordsRead ? ' selected' : ''}>Piliin ang huling salita…</option><option value="-1"${a.noWordsRead ? ' selected' : ''}>Walang nabasang salita</option>${words.map((w, i) => `<option value="${i}"${a.lastWordIndex === i ? ' selected' : ''}>${i + 1}. ${e(w)}</option>`).join('')}</select><small>${m.unreached} salitang hindi naabot.</small></div></div><div class="result-grid"><div class="result-tile"><strong>${fmtTime(a.elapsedMs)}</strong><small>Oras ng pagbasa</small></div><div class="result-tile"><strong>${m.errors ?? '—'}</strong><small>Mali sa nabasang bahagi</small></div><div class="result-tile"><strong>${m.accuracy == null ? '—' : number(m.accuracy) + '%'}</strong><small>Katumpakan sa nabasa</small></div><div class="result-tile"><strong>${number(m.wcpm, 1)}</strong><small>Correct words / minute</small></div></div><div class="note blue"><strong>${m.correct}/${m.total}</strong> salita sa buong passage ang nabasa nang tama (${number(m.passageAccuracy)}%). <strong>${m.attempted}/${m.total}</strong> salita ang naabot. ${a.errors.filter(x => x.index == null && !x.corrected).length ? 'May error na hindi pa nakakabit sa mismong salita.' : ''}</div><label class="check-row section-gap"><input type="checkbox" id="review-assisted"${a.assisted ? ' checked' : ''}> May tulong / model reading sa attempt na ito</label>`}</section>
  ${noRead || !a.questions.length ? '' : `<section class="card"><div class="card-head"><div><h2>Pag-unawa sa binasa</h2><p>${q.correct} tama · ${q.asked} naitanong · ${q.total - q.asked} hindi naitanong</p></div></div>${a.questions.map((question, i) => `<div class="comprehension-row"><h3>${i + 1}. ${e(question.question)}</h3><p class="answer">Gabay na sagot: ${e(question.answer)}</p><div class="choices" role="group" aria-label="Sagot sa tanong ${i + 1}">${[[true, 'Tama', 'good'], [false, 'Mali', 'bad'], [null, 'Hindi naitanong', 'neutral']].map(([v, text, cls]) => `<button data-action="answer" data-index="${i}" data-value="${v}" class="${a.answers[i] === v ? 'selected ' + cls : ''}" aria-pressed="${a.answers[i] === v}">${text}</button>`).join('')}</div></div>`).join('')}</section>`}</div>
  <div class="stack"><section class="card"><div class="card-head"><h2>Teacher notes at profile</h2></div><div class="field"><label for="review-teacherProfile">Reading profile mula sa iyong scoresheet</label><input id="review-teacherProfile" value="${e(a.teacherProfile)}" maxlength="150" placeholder="Opsyonal · profile ayon sa gamit na tool"><small>Manwal na tala. Walang awtomatikong opisyal na classification.</small></div>${noRead ? '' : `<div class="grid-even"><div class="field"><label for="review-task1">Part 1 · Task 1 score</label><input type="number" min="0" max="1000" step="1" id="review-task1" value="${e(a.task1)}" placeholder="Opsyonal"></div><div class="field"><label for="review-task2">Part 1 · Task 2 score</label><input type="number" min="0" max="1000" step="1" id="review-task2" value="${e(a.task2)}" placeholder="Opsyonal"></div></div><div class="field"><label for="review-expression">Expression / phrasing · teacher observation</label><select id="review-expression"><option value="">Hindi minarkahan</option>${[1, 2, 3, 4, 5].map(n => `<option value="${n}"${String(a.expression) === String(n) ? ' selected' : ''}>${n}${n === 1 ? ' · kailangan ng maraming gabay' : n === 5 ? ' · natural at malinaw' : ''}</option>`).join('')}</select></div>`}<div class="field"><label for="review-notes">Mga napansin at susunod na hakbang</label><textarea id="review-notes" rows="4" maxlength="3000" placeholder="Hal. Balikan ang salitang may kambal-katinig. Ulitin ang passage sa susunod na linggo.">${e(a.notes)}</textarea></div><p class="small muted">Tool / activity: ${e(a.toolVersion || 'Sariling reading activity')}</p><div class="section-gap">${btn(`${icon('save')} ${db.active.index + 1 < db.active.queue.length ? 'I-save at Susunod' : 'I-save ang Resulta'}`, 'save-result', 'primary large', 'style="width:100%"')}</div></section>
  ${a.errors.length && !noRead ? `<section class="card"><div class="card-head"><h3>Mga salitang minarkahan</h3></div><div class="word-bank">${a.errors.filter(x => x.index != null).map(x => `<span>${e(words[x.index])}<small>${x.corrected ? 'SC' : a.status === 'unfinished' && x.index > a.lastWordIndex ? 'hindi naabot' : 'mali'}</small></span>`).join('') || '<span class="muted">Hindi pa natukoy ang mga salita.</span>'}</div>${btn('Baguhin ang mga marka', 'back-reading', 'link small')}</section>` : ''}</div></div>`;
}
async function saveResult() {
  collectReview(); const active = db.active, a = active?.attempt; if (!a) return;
  if (!nonReading(a.status)) {
    if (a.elapsedMs <= 0) return toast('Kailangan muna ng aktuwal na oras ng pagbasa.');
    if (a.status === 'unfinished' && a.lastWordIndex < 0 && !a.noWordsRead) return toast('Piliin ang huling salitang nabasa, o piliing walang nabasang salita.');
    for (const key of ['task1', 'task2']) if (a[key] !== '' && (!Number.isInteger(Number(a[key])) || Number(a[key]) < 0 || Number(a[key]) > 1000)) return toast('Maglagay ng wastong buong bilang sa task scores.');
    a.cursor = -1;
  } else { a.elapsedMs = 0; a.errors = []; a.answers = a.questions.map(() => null); a.lastWordIndex = -1; a.started = false; }
  if (!db.attempts.some(x => x.id === a.id)) db.attempts.push(structuredClone(a));
  active.completedIds.push(a.id); sessionIds = [...active.completedIds];
  const next = active.index + 1 < active.queue.length;
  if (next) { active.index++; loadQueueAttempt(); view = 'reading'; }
  else { db.active = null; clockAnchor = null; view = 'summary'; }
  persist(); render(); toast('Naka-save ang resulta ni ' + a.studentName + '.');
  if (a.mode === 'practice' && !nonReading(a.status) && db.settings.sound) successSound();
}
function summaryPage() {
  const records = sessionIds.map(id => db.attempts.find(a => a.id === id)).filter(Boolean);
  return `${heading('Naitala na ang Pagbasa', 'Naka-save na ang mga resulta sa learner history.', btn('Bagong Sesyon', 'setup', 'primary'))}<div class="celebration"><span class="award" aria-hidden="true">🌱</span><div><h2>Bawat basa, isang hakbang pasulong.</h2><p>${records.filter(a => !nonReading(a.status)).length} reading attempts ang naitala. Balikan ang mga difficult words sa learner profile.</p></div></div><section class="card section-gap"><div class="card-head"><h2>Mga resulta ng sesyon</h2>${btn(`${icon('download')} Export CSV`, 'export-session', 'small')}</div>${historyTable(records)}</section><div class="row section-gap">${btn('Tingnan ang mga mag-aaral', 'nav', 'soft', 'data-view="learners"')}${btn('Bumalik sa pangkalahatan', 'nav', '', 'data-view="home"')}</div>`;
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
function exportCSV(attempts) {
  const rows = [['Date (ISO)', 'Class', 'Learner', 'Language', 'Passage', 'Text snapshot', 'Mode', 'Period', 'Tool/version', 'Status', 'Time seconds', 'Limit seconds', 'Total words', 'Words attempted', 'Errors in attempted words', 'Correct words', 'Accuracy in attempted words (%)', 'Correct share of full passage (%)', 'CWPM', 'WPM', 'Unreached words', 'Self corrections', 'Comprehension correct', 'Comprehension asked', 'Comprehension not asked', 'Task 1 score', 'Task 2 score', 'Teacher reading profile', 'Expression rating', 'Assisted', 'Difficult words', 'Notes']];
  for (const a of attempts) {
    const m = metrics(a), q = comprehension(a), words = wordsOf(a.text);
    rows.push([a.date, db.classes.find(c => c.id === a.classId)?.name || '', a.studentName, a.language, a.lessonTitle, a.text, a.mode, a.period, a.toolVersion, statusText(a.status), nonReading(a.status) ? '' : (a.elapsedMs / 1000).toFixed(1), a.limitSeconds || '', m.total, m.attempted, m.errors, m.correct, m.accuracy?.toFixed(2), m.passageAccuracy?.toFixed(2), m.wcpm?.toFixed(2), m.wpm?.toFixed(2), m.unreached, m.selfCorrections, q.correct, q.asked, q.total - q.asked, a.task1, a.task2, a.teacherProfile, a.expression, a.assisted ? 'Yes' : 'No', a.errors.filter(x => !x.corrected && x.index != null && (a.status === 'completed' || x.index <= a.lastWordIndex)).map(x => words[x.index]).join('; '), a.notes]);
  }
  downloadFile('TAGASUBAYBAY_Reading_Records.csv', csv(rows), 'text/csv;charset=utf-8'); toast('Handa na ang CSV download.');
}
function attemptDetails(id) {
  const a = db.attempts.find(x => x.id === id); if (!a) return;
  const m = metrics(a), q = comprehension(a), words = wordsOf(a.text);
  showModal('Reading Record · ' + a.studentName, `<p class="muted small">${dateLabel(a.date)} · ${timeLabel(a.date)} · ${e(a.language)} · ${e(a.mode)} · ${e(a.period)}</p><h3 class="section-gap">${e(a.lessonTitle)}</h3><div class="result-grid"><div class="result-tile"><strong>${nonReading(a.status) ? '—' : fmtTime(a.elapsedMs)}</strong><small>Oras</small></div><div class="result-tile"><strong>${m.errors ?? '—'}</strong><small>Errors</small></div><div class="result-tile"><strong>${m.accuracy == null ? '—' : number(m.accuracy) + '%'}</strong><small>Tama sa nabasa</small></div><div class="result-tile"><strong>${number(m.wcpm, 1)}</strong><small>CWPM</small></div></div><p class="small">Status: <strong>${e(statusText(a.status))}</strong><br>Nabasa: ${m.attempted}/${m.total} · Tama sa buong passage: ${number(m.passageAccuracy)}%<br>Pag-unawa: ${q.correct}/${q.asked} naitanong · ${q.total - q.asked} hindi naitanong<br>Teacher profile: ${e(a.teacherProfile || 'Walang naitala')}<br>Tool / version: ${e(a.toolVersion || 'Sariling activity')}<br>May tulong: ${a.assisted ? 'Oo' : 'Wala'}</p><div class="lesson-preview section-gap">${e(a.text)}</div>${a.errors.length ? `<h3 class="section-gap">Mga marka</h3><div class="word-bank section-gap">${a.errors.map(x => `<span>${e(x.index == null ? 'Hindi tinukoy na salita' : words[x.index])}<small>${x.corrected ? 'Self-corrected' : a.status === 'unfinished' && x.index != null && x.index > a.lastWordIndex ? 'Hindi naabot' : e(x.type)}</small></span>`).join('')}</div>` : ''}${a.notes ? `<div class="note section-gap">${e(a.notes)}</div>` : ''}`, `<div class="dialog-actions">${btn('Progress ng mag-aaral', 'profile', 'soft', `data-id="${e(a.studentId)}"`)}${btn('Isara', 'close-modal')}</div>`);
}
function ranking() {
  const records = selectedReportAttempts().filter(a => a.status === 'completed');
  const base = records.at(-1); if (!base) return toast('Wala pang natapos na pagbasa para sa passage na ito.');
  const group = records.filter(a => a.text === base.text && a.limitSeconds === base.limitSeconds && a.mode === base.mode && a.assisted === base.assisted);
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
  if (db.active && db.active.attempt.mode === 'assessment') return toast('Model audio ay para lamang sa practice.');
  pauseClock(); stopAudio(); const lesson = db.lessons.find(x => x.id === lessonId); if (!lesson) return;
  const stored = await audioStore('get', lessonId).catch(() => null);
  if (db.active) { db.active.attempt.assisted = true; persist(); render(); }
  if (stored?.blob) {
    audioURL = URL.createObjectURL(stored.blob); let el = document.querySelector('#modelAudio'); if (!el) { el = document.createElement('audio'); el.id = 'modelAudio'; el.hidden = true; document.body.appendChild(el); }
    el.src = audioURL; await el.play().catch(() => toast('Pindutin muli ang Pakinggan upang simulan ang audio.')); return;
  }
  const lang = lesson.language === 'English' ? 'en' : 'fil';
  const voices = window.speechSynthesis?.getVoices() || [], voice = voices.find(v => v.lang.toLowerCase().startsWith(lang) || lang === 'fil' && v.lang.toLowerCase().startsWith('tl'));
  if (!voice) return toast('Walang angkop na voice sa device. Mag-record o mag-import ng lesson audio.');
  const utterance = new SpeechSynthesisUtterance(lesson.text); utterance.voice = voice; utterance.lang = voice.lang; utterance.rate = .8; speechSynthesis.speak(utterance);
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
  const data = structuredClone(db); data.active = null; data.backupDate = new Date().toISOString();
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
  if (!channel || isProjector) return;
  const a = db.active?.attempt;
  const data = a && view === 'reading' ? { name: a.studentName, title: a.lessonTitle, text: a.text, cursor: a.cursor, time: db.settings.showProjectorTimer ? fmtTime(currentMs()) : '', language: a.language, level: a.level } : { name: '', title: 'Tara, magbasa tayo!', text: '', cursor: -1, time: '' };
  channel.postMessage({ type: 'reading', data });
}
function projectorPage(data = {}) {
  let i = 0;
  root.innerHTML = `<main class="projector"><div class="projector-head"><div class="row"><img src="./assets/icon.svg" width="46" height="46" alt=""><span class="projector-name">${e(data.name || 'TAGASUBAYBAY')}</span></div>${data.time ? `<span class="timer">${e(data.time)}</span>` : ''}</div>${data.text ? `<div class="projector-text"><div>${data.text.split(/\n+/).map(p => `<p>${wordsOf(p).map(w => { const idx = i++; return `<span class="projector-word ${idx === data.cursor ? 'current' : ''}">${e(w)}</span>`; }).join(' ')}</p>`).join('')}</div></div>` : `<div class="boot"><img class="hero-art" src="./assets/reading-garden.svg" alt="Kuwagong nagbabasa" style="width:min(400px,75vw)"><h1>Handa ka na bang magbasa?</h1><p class="muted">Makinig, subukan, at matuto.</p></div>`}<footer class="projector-label">${e(data.title || 'Bawat basa, may pag-unlad.')} · ${e(data.language || 'English & Filipino')}</footer></main>`;
}
async function openProjector() {
  if (native) await native.openProjector();
  else { const win = window.open(new URL('./index.html?projector=1', location.href).href, 'tagasubaybay-learner', 'popup,width=1200,height=800'); if (!win) toast('Payagan ang popup para mabuksan ang learner display.'); }
  setTimeout(broadcast, 600);
}
function updateMessage() {
  if (!updateState) return native ? 'Handa para sa GitHub release updates.' : navigator.onLine ? 'Online · maaaring ihanda ang offline copy.' : 'Offline · ginagamit ang naka-save na app.';
  const s = updateState.status;
  return ({ checking: 'Tinitingnan ang GitHub release…', available: `May bagong bersyon: ${updateState.version || ''}`, none: 'Pinakabagong bersyon na ang gamit mo.', downloading: `Dina-download ang update… ${Math.round(updateState.percent || 0)}%`, downloaded: 'Handa na ang update. I-save muna ang sesyon bago mag-install.', error: updateState.message || 'Hindi matingnan ang update. Suriin ang internet at GitHub release.' })[s] || '';
}
async function checkUpdate() {
  if (native) { updateState = { status: 'checking' }; render(); await native.checkUpdate().catch(err => { updateState = { status: 'error', message: err.message }; render(); }); }
  else if (swRegistration) {
    await swRegistration.update().catch(() => toast('Hindi matingnan ang update habang offline.'));
    const installing = swRegistration.installing;
    if (installing && installing.state !== 'installed' && installing.state !== 'redundant') await new Promise(resolve => {
      const timeout = setTimeout(resolve, 15000);
      installing.addEventListener('statechange', () => { if (['installed', 'redundant'].includes(installing.state)) { clearTimeout(timeout); resolve(); } });
    });
    if (swRegistration.waiting) {
      if (db.active) return toast('May app update. I-save muna ang kasalukuyang sesyon bago buksan muli ang app.');
      showModal('May bagong web app version', '<p class="muted">Naka-save ang iyong records. I-update at buksan muli ang app.</p>', `<div class="dialog-actions">${btn('Mamaya', 'close-modal')}${btn('I-update ang App', 'apply-web-update', 'primary')}</div>`);
    } else toast('Walang bagong web app update sa ngayon.');
  } else toast('Available ang automatic web updates kapag binuksan mula sa naka-host na HTTPS app.');
}
function help() {
  showModal('Gabay sa TAGASUBAYBAY', `<div class="stack"><p><strong>1. Ihanda ang klase.</strong> Sa Mga Mag-aaral, idagdag ang klase at mga pangalan. May permanenteng learner ID para manatiling magkasama ang history.</p><p><strong>2. Pumili ng babasahin.</strong> May English at Filipino practice texts. Maaari kang magdagdag ng sariling passage at questions.</p><p><strong>3. Sukatin ang pagbasa.</strong> Space ang simula at pause. ↑ ang error counter. I-tap ang salita para matukoy ang error. Z ang Undo at S ang self-correction.</p><p><strong>4. Itala ang resulta.</strong> → kapag natapos. Kung hindi natapos, piliin ang huling salitang nabasa. ↓ para sa absent o hindi nakabasa.</p><p><strong>5. Balikan ang progress.</strong> Sa learner profile, magkahiwalay ang English at Filipino. Ihambing ang parehong passage at kondisyon at sanayin ang difficult words.</p><p><strong>6. Gumawa ng backup.</strong> Naka-save sa device ang records. Gamitin ang backup upang ilipat sa ibang laptop. Kasama ang lesson audio.</p><div class="note blue">Sa CRLA-style use, ilagay ang tool/version, period, task scores, at profile ayon sa ginagamit na scoresheet. Hindi ito awtomatikong submission sa DepEd portal.</div></div>`);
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
      case 'resume': modal.close(); view = db.active?.stage === 'review' ? 'review' : 'reading'; render(); break;
      case 'profile': if (modal.open) modal.close(); studentId = el.dataset.id; profileLesson = ''; nav('profile'); break;
      case 'profile-language': profileLanguage = el.dataset.language; profileLesson = ''; render(); break;
      case 'edit-class': editClass(el.dataset.id || ''); break;
      case 'edit-student': editStudent(el.dataset.id); break;
      case 'edit-lesson': editLesson(el.dataset.id || ''); break;
      case 'toggle-clock': if (clockAnchor != null) { pauseClock(); render(); } else startClock(); break;
      case 'quick-error': case 'undo': case 'self-correct': readingMark(action); break;
      case 'word': readingMark('word', Number(el.dataset.index)); break;
      case 'word-tool': wordTool = el.dataset.tool; render(); break;
      case 'correct-error': {
        const found = db.active?.attempt.errors.find(x => x.id === el.dataset.id); if (found) { pushUndo(); found.corrected = true; persist(); render(); } break;
      }
      case 'finish-reading': finishReading('completed'); break;
      case 'unfinished': finishReading('unfinished'); break;
      case 'leave-reading': pauseClock(); persist(); view = pageBeforeRun; render(); toast('Naka-save ang sesyon. Puwedeng ipagpatuloy.'); break;
      case 'back-reading': collectReview(); if (db.active) { db.active.stage = 'reading'; view = 'reading'; persist(); render(); } break;
      case 'save-result': await saveResult(); break;
      case 'answer': db.active.attempt.answers[Number(el.dataset.index)] = el.dataset.value === 'true' ? true : el.dataset.value === 'false' ? false : null; persist(); render(); break;
      case 'skip-reader': skipDialog(); break;
      case 'skip-reason': db.active.attempt.status = el.dataset.status; db.active.stage = 'review'; modal.close(); view = 'review'; persist(); render(); break;
      case 'reset-attempt':
        pauseClock(); showModal('Ulitin ang kasalukuyang attempt?', '<p class="muted">Magsisimula muli ang oras at mga marka ng hindi pa na-save na attempt. Nananatili ang mga dati nang na-save na records.</p>', `<div class="dialog-actions">${btn('Bumalik', 'close-modal')}${btn('Simulan Muli', 'confirm-reset', 'primary')}</div>`); render(); break;
      case 'confirm-reset': loadQueueAttempt(); persist(); modal.close(); view = 'reading'; render(); break;
      case 'font-up': db.settings.fontSize = Math.min(64, db.settings.fontSize + 2); persist(); render(); break;
      case 'font-down': db.settings.fontSize = Math.max(24, db.settings.fontSize - 2); persist(); render(); break;
      case 'select-all-students': document.querySelectorAll('#setupStudents input').forEach(x => { x.checked = true; }); break;
      case 'attempt-details': attemptDetails(el.dataset.id); break;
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
      case 'download-update': await native?.downloadUpdate(); break;
      case 'apply-update':
        if (db.active) { toast('I-save muna ang resulta at tapusin ang sesyon bago mag-install ng update.'); break; }
        persist(); await saveChain; await native?.installUpdate(); break;
      case 'apply-web-update':
        if (db.active) return toast('Tapusin muna ang kasalukuyang sesyon.');
        persist(); applyingWebUpdate = true; swRegistration?.waiting?.postMessage('ACTIVATE_UPDATE'); break;
      case 'install-app':
        if (installPrompt) { await installPrompt.prompt(); await installPrompt.userChoice; installPrompt = null; }
        else showModal('I-install ang Web App', '<div class="stack"><p>Sa Chrome o Edge, buksan ang browser menu at piliin ang <strong>Install app</strong> o <strong>Add to Home Screen</strong>.</p><p>Sa iPhone o iPad, buksan sa Safari, pindutin ang Share at piliin ang Add to Home Screen.</p><p class="small muted">Kailangang mabuksan muna ang naka-host na app habang online. Hiwalay ang Windows installer na makukuha sa GitHub releases.</p></div>');
        break;
      case 'practice-bank': {
        const s = studentById(el.dataset.student), words = practiceWords(s.id, db.attempts).filter(x => x.language === profileLanguage).slice(0, 30); if (!words.length) break;
        const id = 'word-bank-' + s.id + '-' + profileLanguage;
        let lesson = db.lessons.find(l => l.id === id);
        if (!lesson) { lesson = { id, color: 'lemon' }; db.lessons.push(lesson); }
        Object.assign(lesson, { title: 'Mga Salitang Babalikan · ' + s.name, language: profileLanguage, level: 'Salita', text: words.map(x => x.word).join('\n'), questions: [], skill: 'Personal na word practice' });
        persist(); setupDialog({ lesson: id, student: s.id, practice: true }); break;
      }
    }
  } catch (error) { console.error('TAGASUBAYBAY action failed:', action, error.message); toast('Hindi natuloy ang hakbang: ' + error.message); }
});
document.addEventListener('submit', ev => {
  const form = ev.target; ev.preventDefault();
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
    Object.assign(db.settings, { fontSize: Number(fd.get('fontSize')), showProjectorTimer: fd.has('showProjectorTimer'), sound: fd.has('sound'), reducedMotion: fd.has('reducedMotion') });
    persist(); render(); toast('Naka-save ang settings.');
  }
});
document.addEventListener('input', ev => {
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
  if (id === 'setupClass') { document.querySelector('#setupStudents').innerHTML = studentChecks(db.classes.find(c => c.id === el.value)); }
  if (id === 'setupLanguage') { document.querySelector('#setupLesson').innerHTML = db.lessons.filter(l => l.language === el.value).map(l => `<option value="${e(l.id)}">${e(l.title)}</option>`).join(''); }
  if (id === 'setupMode') { document.querySelector('#setupPeriod').disabled = el.value === 'practice'; }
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
window.addEventListener('keydown', ev => {
  if (view !== 'reading' || modal.open || /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName) || ev.ctrlKey || ev.altKey || ev.metaKey || ev.repeat) return;
  const actions = { ArrowUp: 'quick-error', ArrowRight: 'finish-reading', ArrowDown: 'skip-reader', z: 'undo', Z: 'undo', s: 'self-correct', S: 'self-correct', r: 'reset-attempt', R: 'reset-attempt' };
  if (ev.code === 'Space') { ev.preventDefault(); document.querySelector('[data-action="toggle-clock"]')?.click(); }
  else if (ev.key === 'ArrowLeft') { ev.preventDefault(); pauseClock(); const id = db.active.completedIds.at(-1); if (id) attemptDetails(id); else toast('Ito ang unang mag-aaral sa sesyon.'); render(); }
  else if (actions[ev.key]) { ev.preventDefault(); document.querySelector(`[data-action="${actions[ev.key]}"]`)?.click(); }
});
window.addEventListener('beforeunload', () => { if (!isProjector && db) { pauseClock(); persist(); } });
window.addEventListener('beforeinstallprompt', ev => { ev.preventDefault(); installPrompt = ev; });
modal.addEventListener('cancel', ev => { if (mediaRecorder?.state === 'recording') { ev.preventDefault(); toast('Ihinto at i-save muna ang recording.'); } else stopAudio(); });
if (channel) channel.onmessage = ev => { if (isProjector && ev.data?.type === 'reading') projectorPage(ev.data.data); else if (!isProjector && ev.data?.type === 'request') broadcast(); };

async function boot() {
  if (isProjector) { projectorPage(); channel?.postMessage({ type: 'request' }); return; }
  let loaded, recovered = false;
  try {
    if (native) { const result = await native.loadData(); loaded = result.data; recovered = result.recovered; }
    else { const raw = localStorage.getItem(KEY); loaded = raw ? JSON.parse(raw) : null; }
    if (loaded) {
      const active = loaded.active; db = validateBackup(loaded); db.settings = { ...initialData().settings, ...db.settings }; db.active = active || null;
      if (db.active && (!db.active.attempt || !Array.isArray(db.active.queue) || !db.active.config || !['reading', 'review'].includes(db.active.stage))) { db.active = null; recovered = true; }
      if (db.active) { db.active.interrupted = true; clockAnchor = null; }
    } else db = initialData();
  } catch (err) {
    root.innerHTML = `<div class="boot"><img src="./assets/icon.svg" width="70" height="70" alt=""><h1>Hindi mabuksan ang reading records</h1><p>${e(err.message)}</p><p class="muted">Nananatili ang dating data. Isara at buksan muli ang app; gamitin ang iyong backup kung kailangan.</p></div>`; return;
  }
  render();
  if (recovered) toast('Naibalik ang huling ligtas na kopya ng iyong records. Gumawa ng bagong backup.');
  timerId = setInterval(updateClock, 100);
  setInterval(() => { if (db.active && clockAnchor != null) { persist(); broadcast(); } }, 1000);
  if (native) native.onUpdate(info => { updateState = info; if (view === 'settings') { const el = document.querySelector('#updateStatus'); if (el) el.textContent = updateMessage(); if (['available', 'downloaded', 'error', 'none'].includes(info.status)) render(); } });
  if (!native && !qaMode && 'serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    try {
      swRegistration = await navigator.serviceWorker.register('./sw.js');
      let switching = false;
      navigator.serviceWorker.addEventListener('controllerchange', () => { if (applyingWebUpdate && !switching && !db.active) { switching = true; location.reload(); } });
    } catch { /* Browser-local operation remains available without install support. */ }
  }
}
boot();
