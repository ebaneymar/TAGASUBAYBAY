import test from 'node:test';
import assert from 'node:assert/strict';
import { metrics, readingQueue, addWordError, comprehension, comparable, previousComparable, practiceWords, validateBackup, csv, fmtTime } from '../web/core.js';
import { initialData } from '../web/data.js';
function attempt(extra = {}) { return { id: 'a1', studentId: 's1', date: '2026-12-01T00:00:00Z', text: 'Isa dalawa tatlo apat lima', language: 'Filipino', status: 'completed', mode: 'assessment', limitSeconds: 120, elapsedMs: 30000, errors: [], answers: [], questions: [], lastWordIndex: 4, assisted: false, ...extra }; }
test('elapsed-time rate uses correct words, not total words', () => {
  const a = attempt({ errors: [{ id: 'e1', index: 2, corrected: false }] });
  const m = metrics(a); assert.equal(m.correct, 4); assert.equal(m.accuracy, 80); assert.equal(m.wcpm, 8); assert.equal(m.wpm, 10);
});
test('linking an up-arrow error to a word does not double-count', () => {
  const a = attempt({ errors: [{ id: 'e1', index: null, type: 'misread', corrected: false }] });
  addWordError(a, 2); assert.equal(a.errors.length, 1); assert.equal(metrics(a).errors, 1);
  assert.equal(addWordError(a, 2), false); assert.equal(metrics(a).errors, 1);
});
test('self-corrected words remain recorded and are scored correctly', () => {
  const a = attempt({ errors: [{ id: 'e1', index: 2, corrected: true }] });
  assert.equal(metrics(a).errors, 0); assert.equal(metrics(a).selfCorrections, 1); assert.equal(metrics(a).accuracy, 100);
});
test('unfinished passages keep coverage separate from attempted-word accuracy', () => {
  const m = metrics(attempt({ status: 'unfinished', lastWordIndex: 1, errors: [{ id: 'e1', index: 4, corrected: false }] }));
  assert.equal(m.attempted, 2); assert.equal(m.errors, 0); assert.equal(m.coverage, 40); assert.equal(m.accuracy, 100); assert.equal(m.passageAccuracy, 40); assert.equal(m.unreached, 3);
});
test('absence, inability, and unassessed status have no invented zero score', () => {
  for (const status of ['absent', 'unable', 'not_assessed']) { const m = metrics(attempt({ status })); assert.equal(m.wcpm, null); assert.equal(m.accuracy, null); assert.equal(m.errors, null); }
});
test('zero time and no words read never yield an infinite reading rate', () => {
  assert.equal(metrics(attempt({ elapsedMs: 0 })).wcpm, null);
  assert.equal(metrics(attempt({ status: 'unfinished', lastWordIndex: -1 })).wcpm, null);
});
test('comprehension preserves not-asked questions', () => {
  assert.deepEqual(comprehension(attempt({ questions: [{}, {}, {}], answers: [true, false, null] })), { total: 3, asked: 2, correct: 1, percent: 50 });
});
test('progress does not compare languages, assistance, passages, or conditions', () => {
  const a = attempt(); for (const change of [{ language: 'English' }, { text: 'Another passage' }, { mode: 'practice' }, { assisted: true }, { limitSeconds: 0 }, { studentId: 'other' }]) assert.equal(comparable(a, attempt(change)), false);
  assert.equal(comparable(a, attempt({ id: 'a2' })), true);
});
test('most recent earlier comparable record is selected', () => {
  const current = attempt({ id: 'now', date: '2026-12-03T00:00:00Z' });
  const records = [attempt({ id: 'old' }), attempt({ id: 'mid', date: '2026-12-02T00:00:00Z' }), attempt({ id: 'future', date: '2026-12-04T00:00:00Z' })];
  assert.equal(previousComparable(current, records).id, 'mid');
});
test('personal word bank keeps languages separate and ignores self-corrections', () => {
  const records = [attempt({ errors: [{ id: 'e1', index: 1, corrected: false }, { id: 'e2', index: 2, corrected: true }] }), attempt({ id: 'a2', language: 'English', errors: [{ id: 'e3', index: 1, corrected: false }] })];
  const words = practiceWords('s1', records); assert.equal(words.length, 2); assert.deepEqual(words.map(x => x.language).sort(), ['English', 'Filipino']);
});
test('CSV quotes names and prevents spreadsheet formula execution', () => {
  const output = csv([['=HYPERLINK("x")', 'Santos, Maria', 'a\nb']]); assert.ok(output.includes("'=")); assert.ok(output.includes('"Santos, Maria"')); assert.ok(output.includes('"a\nb"'));
});
test('backup validation retains learner identity and rejects corrupt records', () => {
  const db = initialData(); const a = attempt(); db.attempts.push(a);
  assert.equal(validateBackup(db).classes[0].students[0].id, 'sample-maria');
  assert.throws(() => validateBackup({ ...db, attempts: [{ ...a, elapsedMs: -1 }] }));
  assert.throws(() => validateBackup({ ...db, attempts: [{ ...a, errors: [{ id: 'e', index: 50, corrected: false }] }] }));
  assert.throws(() => validateBackup({ ...db, schema: 99 }));
});
test('restoring a backup does not resume a foreign active session', () => {
  const db = initialData(); db.active = { timer: 'running' }; assert.equal(validateBackup(db).active, null);
});
test('stopwatch formatting handles minute boundaries and long sessions', () => {
  assert.equal(fmtTime(60000), '01:00.0'); assert.equal(fmtTime(123456), '02:03.5');
  assert.equal(fmtTime(59999), '01:00.0');
});

test('line reading rotates the selected readers through every nonempty line', () => {
  const data = initialData(), students = data.classes[0].students.slice(0, 2);
  const lesson = { ...data.lessons[0], text: ' Isa po.  \r\n\r\nDalawa po.\n Tatlo po.\rApat po.' };
  const queue = readingQueue(students, lesson, 'class', 'lines');
  assert.deepEqual(queue.map(q => [q.studentId, q.lineNumber, q.text]), [
    [students[0].id, 1, 'Isa po.'], [students[1].id, 2, 'Dalawa po.'],
    [students[0].id, 3, 'Tatlo po.'], [students[1].id, 4, 'Apat po.']
  ]);
  assert.ok(queue.every(q => q.lineCount === 4 && !q.questions.length));
});

test('short passages repeat until every reader has their own turn', () => {
  const data = initialData(), students = data.classes[0].students;
  const queue = readingQueue(students, { ...data.lessons[0], text: 'First line.\nSecond line.' }, 'class', 'lines');
  assert.deepEqual(queue.map(q => q.studentId), students.map(s => s.id));
  assert.deepEqual(queue.map(q => q.lineNumber), [1, 2, 1]);
  assert.equal(queue.at(-1).text, 'First line.');
});

test('whole passage turns keep the text and individual comprehension questions', () => {
  const data = initialData(), students = data.classes[0].students;
  const lesson = data.lessons.find(l => l.questions.length);
  const queue = readingQueue(students, lesson, 'class', 'whole');
  assert.equal(queue.length, students.length);
  assert.ok(queue.every(q => q.text === lesson.text && q.level === lesson.level && q.lineNumber == null));
  assert.deepEqual(queue[0].questions, lesson.questions);
  assert.notEqual(queue[0].questions, queue[1].questions);
  assert.deepEqual(readingQueue([], lesson, 'class', 'lines'), []);
  assert.deepEqual(readingQueue(students, { ...lesson, text: '\n \r\n' }, 'class', 'lines'), []);
});

test('an existing 1.0.0 class and saved reading history remain valid', () => {
  const db = initialData(), old = attempt({ pairing: 'lines', text: 'dating linya', lastWordIndex: 1 });
  db.appVersion = '1.0.0'; db.attempts.push(old);
  const restored = validateBackup(JSON.parse(JSON.stringify(db)));
  assert.deepEqual(restored.attempts, [old]);
  assert.equal(restored.classes[0].students[0].id, 'sample-maria');
});
