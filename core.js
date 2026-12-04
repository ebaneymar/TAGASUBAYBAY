export const VERSION = '1.2.3';
export const SCHEMA = 1;
export const READING_SIZES = {
  passage: { key: 'fontSize', min: 18, max: 64, step: 2, initial: 34 },
  word: { key: 'wordFontSize', min: 24, max: 160, step: 4, initial: 96 }
};
export function readingSize(settings, mode) {
  const range = READING_SIZES[mode];
  const value = Number(settings?.[range.key]);
  return Number.isFinite(value) && value > 0 ? Math.min(range.max, Math.max(range.min, Math.round(value))) : range.initial;
}
export const uid = () => globalThis.crypto?.randomUUID?.() || `id-${Date.now()}-${Math.random().toString(36).slice(2)}`;
export const wordsOf = text => String(text || '').trim().split(/\s+/u).filter(Boolean);
export const linesOf = text => String(text || '').split(/\r\n?|\n/u).map(line => line.trim()).filter(Boolean);

export function readingQueue(students, lesson, classId, pairing) {
  const lines = linesOf(lesson.text);
  if (!students.length || !lines.length) return [];
  const oneLine = pairing === 'lines';
  const count = oneLine ? Math.max(students.length, lines.length) : students.length;
  return Array.from({ length: count }, (_, turn) => {
    const student = students[turn % students.length];
    const line = turn % lines.length;
    return {
      studentId: student.id, studentName: student.name, classId, lessonId: lesson.id,
      lessonTitle: lesson.title, language: lesson.language,
      text: oneLine ? lines[line] : lesson.text,
      level: oneLine && lesson.level === 'Kuwento' ? 'Pangungusap' : lesson.level,
      questions: oneLine ? [] : structuredClone(lesson.questions),
      ...(oneLine ? { lineNumber: line + 1, lineCount: lines.length } : {})
    };
  });
}

export const cleanWord = word => String(word).normalize('NFC').replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '').toLocaleLowerCase();
export const escape = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const fmtTime = ms => {
  const tenths = Math.round(Math.max(0, ms) / 100);
  return `${Math.floor(tenths / 600).toString().padStart(2, '0')}:${(tenths % 600 / 10).toFixed(1).padStart(4, '0')}`;
};
export const nonReading = status => ['absent', 'not_assessed', 'unable'].includes(status);
export const statusText = status => ({ completed: 'Natapos', unfinished: 'Hindi natapos', absent: 'Absent', not_assessed: 'Hindi pa nasuri', unable: 'Hindi pa nakabasa' }[status] || status);
export const fingerprint = text => {
  let hash = 2166136261;
  for (const c of String(text).normalize('NFC')) { hash ^= c.codePointAt(0); hash = Math.imul(hash, 16777619); }
  return (hash >>> 0).toString(16);
};

export const WORD_RESULTS = ['correct', 'incorrect', 'missed'];
export const wordResultLabel = outcome => ({ correct: 'Correct', incorrect: 'Incorrect', missed: 'Not read properly' }[outcome] || 'Not scored');

export function markNextWord(attempt, outcome) {
  if (!WORD_RESULTS.includes(outcome) || !Array.isArray(attempt.wordMarks)) return false;
  const index = attempt.wordMarks.length;
  if (index >= wordsOf(attempt.text).length) return false;
  attempt.wordMarks.push(outcome);
  if (outcome !== 'correct') attempt.errors.push({ id: uid(), index, type: outcome === 'missed' ? 'not_read_properly' : 'misread', corrected: false });
  attempt.lastWordIndex = index;
  attempt.noWordsRead = false;
  return true;
}

export function undoLastWord(attempt) {
  if (!attempt.wordMarks?.length) return false;
  const index = attempt.wordMarks.length - 1;
  attempt.wordMarks.pop();
  attempt.errors = attempt.errors.filter(err => err.index !== index);
  attempt.lastWordIndex = index - 1;
  return true;
}

export function readingTasks(attempts) {
  const tasks = new Map();
  const ordered = attempts.filter(a => !nonReading(a.status)).sort((a,b) => new Date(a.date) - new Date(b.date));
  for (const a of ordered) {
    const key = JSON.stringify([a.studentId, a.language]);
    if (!tasks.has(key)) tasks.set(key, { studentId: a.studentId, language: a.language, words: new Set() });
    const pending = tasks.get(key).words, words = wordsOf(a.text);
    if (Array.isArray(a.wordMarks)) {
      a.wordMarks.forEach((outcome, i) => {
        const word = cleanWord(words[i] || '');
        if (!word) return;
        if (outcome === 'incorrect' || outcome === 'missed') pending.add(word);
        else if (a.taskPractice) pending.delete(word);
      });
    } else {
      for (const err of a.errors || []) {
        if (err.corrected || !Number.isInteger(err.index) || (a.status !== 'completed' && err.index > (a.lastWordIndex ?? -1))) continue;
        const word = cleanWord(words[err.index] || '');
        if (word) pending.add(word);
      }
    }
  }
  return [...tasks.values()].filter(t => t.words.size).map(t => ({ ...t, words: [...t.words] }));
}

// A passage word is scored once. Self-corrections remain in the record but
// do not count as errors. Unlocated keyboard errors are counted separately.
export function metrics(attempt) {
  const total = wordsOf(attempt.text).length;
  if (nonReading(attempt.status)) return { total, attempted: 0, errors: null, correct: null, accuracy: null, passageAccuracy: null, wcpm: null, wpm: null, coverage: 0, unreached: total, selfCorrections: 0 };
  const marked = Array.isArray(attempt.wordMarks);
  const attempted = marked ? attempt.wordMarks.length : attempt.status === 'completed' ? total : Math.min(total, Math.max(0, Number(attempt.lastWordIndex ?? -1) + 1));
  const events = attempt.errors || [];
  const located = new Set(events.filter(e => !e.corrected && Number.isInteger(e.index) && e.index >= 0 && e.index < attempted).map(e => e.index));
  const unlocated = events.filter(e => !e.corrected && e.index == null).length;
  const errors = marked ? attempt.wordMarks.filter(outcome => outcome !== 'correct').length : Math.min(attempted, located.size + unlocated);
  const correct = Math.max(0, attempted - errors);
  const seconds = Math.max(0, Number(attempt.elapsedMs) || 0) / 1000;
  return {
    total, attempted, errors, correct,
    accuracy: attempted ? correct / attempted * 100 : null,
    passageAccuracy: total ? correct / total * 100 : null,
    wpm: seconds > 0 && attempted ? attempted * 60 / seconds : null,
    wcpm: seconds > 0 && attempted ? correct * 60 / seconds : null,
    coverage: total ? attempted / total * 100 : 0,
    unreached: total - attempted,
    selfCorrections: events.filter(e => e.corrected).length
  };
}

export function readingDisplay(attempt) {
  if (!Array.isArray(attempt.wordMarks)) return 'Full text with teacher annotation';
  if (attempt.mixedDisplay) return 'Passage and single words';
  return attempt.scoring === 'passage' ? 'Full passage with word scoring' : 'One word at a time';
}
export function comparable(a, b) {
  return a.studentId === b.studentId && a.mode === b.mode && a.language === b.language
    && String(a.text).normalize('NFC') === String(b.text).normalize('NFC')
    && readingDisplay(a) === readingDisplay(b)
    && a.level === b.level && (a.toolVersion || '') === (b.toolVersion || '')
    && (Number(a.limitSeconds) || 0) === (Number(b.limitSeconds) || 0)
    && Boolean(a.assisted) === Boolean(b.assisted)
    && !nonReading(a.status) && !nonReading(b.status);
}

export function previousComparable(attempt, attempts) {
  return attempts.filter(a => a.id !== attempt.id && new Date(a.date) < new Date(attempt.date) && comparable(attempt, a))
    .sort((a, b) => new Date(b.date) - new Date(a.date))[0] || null;
}

export function comprehension(attempt) {
  const answers = attempt.answers || [];
  const asked = answers.filter(a => a === true || a === false).length;
  const correct = answers.filter(a => a === true).length;
  return { total: (attempt.questions || []).length, asked, correct, percent: asked ? correct / asked * 100 : null };
}

export function addWordError(attempt, index, type = 'misread') {
  const limit = wordsOf(attempt.text).length;
  if (!Number.isInteger(index) || index < 0 || index >= limit) return false;
  if (attempt.errors.some(e => e.index === index && !e.corrected)) return false;
  const pending = attempt.errors.find(e => e.index == null && !e.corrected);
  if (pending) { pending.index = index; pending.type = type; }
  else attempt.errors.push({ id: uid(), index, type, corrected: false });
  return true;
}

export function practiceWords(studentId, attempts) {
  const entries = new Map();
  for (const attempt of attempts.filter(a => a.studentId === studentId && !nonReading(a.status)).sort((a, b) => new Date(a.date) - new Date(b.date))) {
    const words = wordsOf(attempt.text);
    for (const e of attempt.errors || []) {
      if (e.corrected || !Number.isInteger(e.index) || (attempt.status !== 'completed' && e.index > (attempt.lastWordIndex ?? -1))) continue;
      const word = cleanWord(words[e.index] || '');
      if (!word) continue;
      const key = `${attempt.language}:${word}`;
      const old = entries.get(key) || { word, language: attempt.language, count: 0, lastSeen: attempt.date };
      old.count++; old.lastSeen = attempt.date; entries.set(key, old);
    }
  }
  return [...entries.values()].sort((a, b) => b.count - a.count || a.word.localeCompare(b.word));
}

export function csv(rows) {
  return '\ufeff' + rows.map(row => row.map(value => {
    let text = String(value ?? '');
    // Prevent spreadsheet formulas from imported learner names or notes.
    if (/^[=+@\-\t\r]/.test(text)) text = "'" + text;
    return '"' + text.replace(/"/g, '""') + '"';
  }).join(',')).join('\r\n');
}

export function validateBackup(value) {
  const fail = () => { throw new Error('Hindi wastong TAGASUBAYBAY backup ang file na ito.'); };
  if (!value || value.schema !== SCHEMA || !Array.isArray(value.classes) || !Array.isArray(value.lessons) || !Array.isArray(value.attempts)) fail();
  if (value.classes.length > 100 || value.lessons.length > 1000 || value.attempts.length > 50000) fail();
  const str = (x, max = 300) => typeof x === 'string' && x.length <= max;
  const ids = new Set();
  for (const c of value.classes) {
    if (!str(c.id) || !str(c.name) || !Array.isArray(c.students) || c.students.length > 1000) fail();
    for (const s of c.students) { if (!str(s.id) || !str(s.name) || !s.name.trim() || ids.has(s.id)) fail(); ids.add(s.id); }
  }
  const lessonIds = new Set();
  for (const l of value.lessons) {
    if (!str(l.id) || lessonIds.has(l.id) || !str(l.title) || !str(l.text, 30000) || !str(l.language) || !Array.isArray(l.questions) || l.questions.length > 30) fail();
    lessonIds.add(l.id);
    if (l.questions.some(q => !q || !str(q.question, 1000) || !str(q.answer, 1500))) fail();
  }
  const attemptIds = new Set();
  for (const a of value.attempts) {
    if (!str(a.id) || attemptIds.has(a.id) || !str(a.studentId) || !str(a.text, 30000) || !Number.isFinite(new Date(a.date).getTime()) || !['completed', 'unfinished', 'absent', 'not_assessed', 'unable'].includes(a.status)) fail();
    attemptIds.add(a.id);
    if (!Number.isFinite(a.elapsedMs) || a.elapsedMs < 0 || a.elapsedMs > 86400000 || !Array.isArray(a.errors) || a.errors.length > 30000 || !Array.isArray(a.answers) || !Array.isArray(a.questions)) fail();
    const wordCount = wordsOf(a.text).length;
    if (a.wordMarks !== undefined && (!Array.isArray(a.wordMarks) || a.wordMarks.length > wordCount || a.wordMarks.some(x => !WORD_RESULTS.includes(x)) || (a.status === 'completed' && a.wordMarks.length !== wordCount) || (nonReading(a.status) && a.wordMarks.length))) fail();
    if (a.lastWordIndex != null && (!Number.isInteger(a.lastWordIndex) || a.lastWordIndex < -1 || a.lastWordIndex >= wordCount)) fail();
    if (a.errors.some(e => !e || !str(e.id) || !(e.index == null || Number.isInteger(e.index) && e.index >= 0 && e.index < wordCount) || typeof e.corrected !== 'boolean')) fail();
    if (a.answers.length !== a.questions.length || a.answers.some(x => x !== null && x !== true && x !== false)) fail();
  }
  // Restore data, not an imported running session or arbitrary settings.
  return { ...value, active: null, settings: { ...value.settings, fontSize: readingSize(value.settings, 'passage'), wordFontSize: readingSize(value.settings, 'word') } };
}
