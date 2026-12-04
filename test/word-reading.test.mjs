import test from 'node:test';
import assert from 'node:assert/strict';
import { markNextWord, undoLastWord, readingTasks, metrics, comparable, validateBackup, readingSize } from '../web/core.js';
import { initialData } from '../web/data.js';
import { buildStudentReport, renderPdf, renderWord, renderExcel } from '../web/reports.js';
import pdfMake from 'pdfmake/build/pdfmake.js';
import fonts from 'pdfmake/build/vfs_fonts.js';
import * as docx from 'docx';
import ExcelJS from 'exceljs';

const student = { id: 'reader-test', name: 'Peña, José', className: 'Grade 2' };
function reading(extra = {}) {
  return { id: 'turn', studentId: student.id, studentName: student.name, date: '2026-12-01T01:00:00Z', language: 'Filipino',
    text: 'Ang pusa ay nasa bahay.', lessonTitle: 'Ang Pusa', mode: 'practice', status: 'unfinished', pairing: 'lines', lineNumber: 1,
    elapsedMs: 20000, wordMarks: [], lastWordIndex: -1, questions: [], answers: [], errors: [], ...extra };
}
function completeFive() {
  const a = reading();
  for (const result of ['correct', 'incorrect', 'missed', 'correct', 'correct']) assert.ok(markNextWord(a, result));
  a.status = 'completed'; return a;
}

test('reading-size preferences survive restore and earlier classes keep their selected passage size', () => {
  const db = initialData();
  db.settings = { fontSize: 46 };
  const old = validateBackup(db).settings;
  assert.equal(readingSize(old, 'word'), 96);
  assert.equal(readingSize(old, 'passage'), 46);
  db.settings = { fontSize: 20, wordFontSize: 136 };
  const restored = validateBackup(JSON.parse(JSON.stringify(db))).settings;
  assert.equal(restored.fontSize, 20);
  assert.equal(restored.wordFontSize, 136);
  assert.equal(readingSize({ fontSize: 4 }, 'passage'), 18);
  assert.equal(readingSize({ wordFontSize: 900 }, 'word'), 160);
  assert.equal(readingSize({ wordFontSize: 'bad' }, 'word'), 96);
});

test('five marks finish exactly five words and retain the two types of errors at their positions', () => {
  const a = completeFive();
  assert.equal(markNextWord(a, 'incorrect'), false);
  assert.deepEqual(a.errors.map(x => [x.index, x.type]), [[1, 'misread'], [2, 'not_read_properly']]);
  const m = metrics(a);
  assert.deepEqual([m.attempted, m.correct, m.errors, m.accuracy, m.wcpm], [5, 3, 2, 60, 9]);
});

test('undo removes only the last outcome and unscored words do not count as reading errors', () => {
  const a = reading(); markNextWord(a, 'incorrect'); markNextWord(a, 'missed'); assert.ok(undoLastWord(a));
  assert.deepEqual(a.wordMarks, ['incorrect']); assert.equal(a.errors.length, 1); assert.equal(a.lastWordIndex, 0);
  markNextWord(a, 'correct'); assert.equal(metrics(a).correct, 1); assert.equal(metrics(a).unreached, 3);
  assert.equal(markNextWord(a, 'unknown'), false); assert.ok(!comparable(a, { ...a, wordMarks: undefined }));
});

test('practice tasks belong to one learner and language and only targeted practice clears a word', () => {
  const a = completeFive(), en = { ...a, id: 'en', language: 'English' }, other = { ...a, id: 'other', studentId: 'another' };
  const practice = reading({ id: 'practice', text: 'Pusa! ay', date: '2026-12-03', taskPractice: true });
  markNextWord(practice, 'correct'); markNextWord(practice, 'missed'); practice.status = 'completed';
  const laterRead = { ...practice, date: '2026-12-02', id: 'ordinary', taskPractice: false, wordMarks: ['correct', 'correct'], errors: [] };
  const tasks = readingTasks([practice, en, laterRead, other, a]);
  assert.deepEqual(tasks.find(t => t.studentId === student.id && t.language === 'Filipino').words, ['ay']);
  assert.deepEqual(tasks.find(t => t.language === 'English').words, ['pusa', 'ay']);
  assert.deepEqual(tasks.find(t => t.studentId === 'another').words, ['pusa', 'ay']);
  assert.deepEqual(readingTasks([a,{ ...practice, wordMarks: ['correct','correct'], errors: [] }]), []);
});

test('reports distinguish not reached, absent, and historical turns without individual marks', () => {
  const a = reading(); markNextWord(a, 'correct');
  const absent = reading({ id: 'abs', status: 'absent' });
  const old = reading({ id:'old', wordMarks: undefined, status:'completed', errors:[{ id:'e', index:null, corrected:false }] });
  const en = reading({ id: 'en', language: 'English' });
  const r = buildStudentReport(student, 'School', [a, absent, old, en, { ...a, studentId: 'other' }], 'Filipino');
  assert.equal(r.turns.length, 3); assert.deepEqual(r.turns[0].wordRows.map(x => x[2]), ['Correct','Not scored','Not scored','Not scored','Not scored']);
  assert.deepEqual(r.turns[1].wordRows, []); assert.equal(r.turns[1].seconds, null); assert.equal(r.turns[1].correct, null);
  assert.deepEqual(r.turns[2].wordRows, [[null,'Unspecified word','Incorrect']]); assert.equal(r.turns[2].correct, 4);
  assert.deepEqual(r.summaries[0].words, []);
});

test('backup round-trips word marks and rejects incomplete, invalid, or absent scores', () => {
  const db = initialData(); const a = completeFive(); db.attempts.push(a);
  assert.deepEqual(validateBackup(JSON.parse(JSON.stringify(db))).attempts[0].wordMarks, a.wordMarks);
  for (const bad of [{wordMarks:['correct']},{wordMarks:['correct','correct','other','correct','correct']},{status:'absent'}]) {
    assert.throws(() => validateBackup({ ...db, attempts:[{...a,...bad}] }));
  }
});

test('report writers produce offline PDF, editable Word, and Excel with numeric scores and literal text', async () => {
  const report = buildStudentReport({...student, name:'=Peña, José'}, 'School', [completeFive()], 'Both', '2026-12-04T01:00:00Z');
  pdfMake.addVirtualFileSystem(fonts);
  const outputs = await Promise.all([renderPdf(report,pdfMake), renderWord(report,docx), renderExcel(report,ExcelJS)]);
  const [pdf,word,xlsx] = await Promise.all(outputs.map(async blob => Buffer.from(await blob.arrayBuffer())));
  assert.equal(pdf.subarray(0,5).toString(), '%PDF-'); assert.ok(word.includes(Buffer.from('word/document.xml'))); assert.ok(xlsx.includes(Buffer.from('xl/workbook.xml')));
  const book = new ExcelJS.Workbook(); await book.xlsx.load(xlsx);
  assert.deepEqual(book.worksheets.map(s => s.name), ['Student progress','Reading turns','Word results','Practice tasks']);
  const name = book.worksheets[0].getCell('A2'); assert.equal(name.type, ExcelJS.ValueType.String); assert.equal(name.value, '=Peña, José');
  assert.equal(book.worksheets[1].getCell('I2').value,20); assert.equal(book.worksheets[1].getCell('N2').value,.6);
  assert.equal(book.worksheets[2].getCell('F4').value, 'Not read properly'); assert.equal(book.worksheets[3].getCell('B2').value, 'pusa');
});
