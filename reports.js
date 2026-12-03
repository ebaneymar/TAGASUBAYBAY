import { metrics, comprehension, wordsOf, wordResultLabel, readingTasks, nonReading, fmtTime, statusText } from './core.js';

const PDF_TYPE = 'application/pdf';
const EXCEL_TYPE = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
const reportDate = new Intl.DateTimeFormat('en-PH', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Manila' });
const reportStatus = { completed: 'Completed', unfinished: 'Stopped early', absent: 'Absent', unable: 'Unable to read', not_assessed: 'Not assessed' };
const time = seconds => seconds == null ? '—' : fmtTime(seconds * 1000);
const percent = value => value == null ? '—' : Number(value.toFixed(1)) + '%';
const scripts = new Map();

export function buildStudentReport(student, school, attempts, scope = 'Both', generated = new Date()) {
  const languages = scope === 'Both' ? ['Filipino', 'English'] : [scope];
  const records = attempts.filter(a => a.studentId === student.id && languages.includes(a.language)).sort((a,b) => new Date(a.date) - new Date(b.date));
  const tasks = readingTasks(records);
  const turns = records.map((a, index) => {
    const m = metrics(a), words = wordsOf(a.text), marked = Array.isArray(a.wordMarks), absent = nonReading(a.status);
    let wordRows = [];
    if (!absent && marked) wordRows = words.map((word, i) => [i + 1, word, wordResultLabel(a.wordMarks[i])]);
    else if (!absent) wordRows = (a.errors || []).map(err => {
      const located = Number.isInteger(err.index) && err.index >= 0 && err.index < words.length;
      const result = err.corrected ? 'Self-corrected' : located && err.index >= m.attempted ? 'Beyond last word reached' : ({ omission: 'Omitted', supplied: 'Teacher supplied', not_read_properly: 'Not read properly' }[err.type] || 'Incorrect');
      return [located ? err.index + 1 : null, located ? words[err.index] : 'Unspecified word', result];
    });
    return { turn: index + 1, date: reportDate.format(new Date(a.date)), language: a.language, title: a.lessonTitle || 'Reading turn', line: a.lineNumber || null, text: a.text,
      mode: a.taskPractice ? 'Missed-word practice' : a.mode === 'assessment' ? 'Assessment' : 'Practice',
      method: marked ? 'Word by word' : 'Full text', status: reportStatus[a.status] || statusText(a.status),
      seconds: absent ? null : a.elapsedMs / 1000, total: m.total, attempted: absent ? null : m.attempted, correct: m.correct, errors: m.errors, accuracy: m.accuracy,
      wcpm: m.wcpm, wordRows, notes: a.notes || '', comprehension: comprehension(a), profile: a.teacherProfile || '', assessmentPeriod: a.period || '', toolVersion: a.toolVersion || '' };
  });
  const summaries = languages.map(language => {
    const inLanguage = turns.filter(t => t.language === language && t.seconds != null), latest = inLanguage.at(-1);
    return { language, readings: inLanguage.length, latest: latest?.date || '', correct: latest?.correct ?? null,
      attempted: latest?.attempted ?? null, accuracy: latest?.accuracy ?? null, seconds: latest?.seconds ?? null, words: tasks.find(t => t.language === language)?.words || [] };
  });
  return { name: student.name, className: student.className || '', school: school || '', scope: languages.join(' and '), generated: reportDate.format(new Date(generated)), summaries, turns };
}

function reportSections(report) {
  const sections = [{ title: 'Reading progress', paragraphs: [], tables: [{
    heads: ['Language', 'Reading turns', 'Latest correct / scored', 'Latest accuracy', 'Latest time'], widths: ['*', 'auto', '*', '*', 'auto'],
    rows: report.summaries.map(s => [s.language, s.readings, s.correct == null ? '—' : `${s.correct} / ${s.attempted}`, percent(s.accuracy), time(s.seconds)])
  } ] }, { title: 'Words to practice', paragraphs: report.summaries.map(s => `${s.language} · ${s.words.length ? s.words.join(', ') : 'No words currently assigned.'}`), tables: [] }];
  if (!report.turns.length) sections.push({ title: 'Reading history', paragraphs: ['No reading turns recorded for the selected language.'], tables: [] });
  for (const t of report.turns) {
    const paragraphs = [`${t.date} · ${t.language} · ${t.mode} · ${t.status}`];
    if (t.seconds != null) {
      paragraphs.push(`${t.method} · ${time(t.seconds)} · ${t.correct} correct / ${t.attempted} scored · ${t.errors} errors · ${percent(t.accuracy)} accuracy`);
      if (t.comprehension.asked) paragraphs.push(`Comprehension · ${t.comprehension.correct} of ${t.comprehension.asked} questions answered correctly`);
      if (t.method === 'Full text') paragraphs.push('Individual marks available from this turn are listed below. Other words have no individual mark.');
    }
    if (t.profile) paragraphs.push(`Teacher reading profile · ${t.profile}`);
    if (t.notes) paragraphs.push(`Teacher notes · ${t.notes}`);
    sections.push({ title: `${t.turn}. ${t.title}${t.line ? ' · Line ' + t.line : ''}`, paragraphs, tables: t.wordRows.length ? [{ heads: ['Position', 'Word', 'Recorded result'], widths: ['auto', '*', '*'], rows: t.wordRows }] : [] });
  }
  return sections;
}

export async function renderPdf(report, pdfMake) {
  const content = [{ text: 'TAGASUBAYBAY', color: '#477064', fontSize: 11, bold: true, characterSpacing: 1 },
    { text: 'Student reading progress', fontSize: 23, bold: true, margin: [0, 5, 0, 5] }, { text: report.name, fontSize: 16, bold: true },
    { text: [report.className, report.school, report.scope].filter(Boolean).join(' · '), color: '#43594f' },
    { text: 'Prepared ' + report.generated, fontSize: 9, margin: [0, 4, 0, 8] }];
  for (const section of reportSections(report)) {
    content.push({ text: section.title, fontSize: 13, bold: true, color: '#204f40', margin: [0, 12, 0, 4], headlineLevel: 1 });
    for (const paragraph of section.paragraphs) content.push({ text: paragraph, margin: [0, 1, 0, 3] });
    for (const table of section.tables) content.push({ layout: 'lightHorizontalLines', fontSize: 9, table: {
      headerRows: 1, widths: table.widths, body: [table.heads.map(text => ({ text, bold: true, fillColor: '#e8f1eb' })),
        ...table.rows.map(row => row.map(x => String(x ?? '—')))] } });
  }
  const definition = { info: { title: 'Student reading progress · ' + report.name, author: 'TAGASUBAYBAY' }, pageSize: 'A4', pageMargins: [38, 38, 38, 40],
    defaultStyle: { font: 'Roboto', fontSize: 10, color: '#21352c' }, content,
    footer: (page, pages) => ({ text: `${page} / ${pages}`, alignment: 'right', fontSize: 9, margin: [0, 8, 38, 0] }),
    pageBreakBefore: (node, next) => node.headlineLevel === 1 && !next.length };
  return new Promise((resolve, reject) => {
    try { pdfMake.createPdf(definition).getBuffer(bytes => resolve(new Blob([bytes], { type: PDF_TYPE }))); } catch (err) { reject(err); }
  });
}

export async function renderWord(report, word) {
  const { Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell, WidthType, HeadingLevel } = word;
  const paragraph = (text, options = {}) => new Paragraph({ text, spacing: { after: 65 }, ...options });
  const children = [paragraph('TAGASUBAYBAY'), paragraph('Student reading progress', { heading: HeadingLevel.TITLE }),
    paragraph(report.name, { heading: HeadingLevel.HEADING_1 }), paragraph([report.className, report.school, report.scope].filter(Boolean).join(' · ')), paragraph('Prepared ' + report.generated)];
  for (const section of reportSections(report)) {
    children.push(paragraph(section.title, { heading: HeadingLevel.HEADING_2, keepNext: true }));
    for (const text of section.paragraphs) children.push(paragraph(text));
    for (const table of section.tables) {
      const row = (items, header) => new TableRow({ tableHeader: header, children: items.map(value => new TableCell({
        shading: header ? { fill: 'E8F1EB' } : undefined,
        children: [new Paragraph({ children: [new TextRun({ text: String(value ?? '—'), bold: header })] })]
      })) });
      children.push(new Table({ width: { size: 100, type: WidthType.PERCENTAGE }, rows: [row(table.heads, true), ...table.rows.map(items => row(items, false))] }));
    }
  }
  const document = new Document({ creator: 'TAGASUBAYBAY', title: 'Student reading progress · ' + report.name,
    styles: { default: { document: { run: { font: 'Calibri', size: 22, color: '21352C' } } } }, sections: [{ properties: {}, children }] });
  return Packer.toBlob(document);
}

export async function renderExcel(report, ExcelJS) {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'TAGASUBAYBAY';
  const sheet = (name, titles, widths) => {
    const ws = workbook.addWorksheet(name, { views: [{ state: 'frozen', ySplit: 1 }] });
    ws.columns = titles.map((header, i) => ({ header, width: widths[i] }));
    const header = ws.getRow(1);
    header.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    header.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF285B49' } };
    header.height = 22;
    return ws;
  };
  const summary = sheet('Student progress', ['Student', 'Class', 'School', 'Prepared', 'Language', 'Reading turns', 'Latest turn', 'Latest correct', 'Latest scored', 'Latest accuracy', 'Latest time (seconds)', 'Words assigned'], [27, 24, 28, 25, 14, 16, 25, 16, 16, 17, 23, 18]);
  for (const s of report.summaries) summary.addRow([report.name, report.className, report.school, report.generated, s.language, s.readings, s.latest, s.correct, s.attempted, s.accuracy == null ? null : s.accuracy / 100, s.seconds, s.words.length]);
  summary.getColumn(10).numFmt = '0.0%'; summary.getColumn(11).numFmt = '0.0';
  const turns = sheet('Reading turns', ['Turn', 'Date (Manila)', 'Language', 'Passage', 'Line', 'Mode', 'Display', 'Status', 'Seconds', 'Total words', 'Words scored', 'Correct', 'Errors', 'Accuracy', 'Correct words/min', 'Full text', 'Comprehension correct', 'Questions asked', 'Teacher notes', 'Teacher reading profile', 'Period', 'Tool/version'], [8, 25, 14, 32, 9, 22, 16, 18, 15, 15, 15, 12, 12, 14, 21, 50, 22, 17, 35, 24, 16, 22]);
  const marks = sheet('Word results', ['Turn', 'Language', 'Passage', 'Position', 'Word', 'Recorded result'], [8, 14, 32, 12, 25, 28]);
  for (const t of report.turns) {
    turns.addRow([t.turn, t.date, t.language, t.title, t.line, t.mode, t.method, t.status, t.seconds, t.total, t.attempted, t.correct, t.errors, t.accuracy == null ? null : t.accuracy / 100, t.wcpm, t.text, t.comprehension.asked ? t.comprehension.correct : null, t.comprehension.asked || null, t.notes, t.profile, t.assessmentPeriod, t.toolVersion]);
    for (const [index, word, result] of t.wordRows) marks.addRow([t.turn, t.language, t.title, index, word, result]);
  }
  turns.getColumn(9).numFmt = '0.0'; turns.getColumn(14).numFmt = '0.0%'; turns.getColumn(15).numFmt = '0.0';
  const tasks = sheet('Practice tasks', ['Language', 'Word to practice'], [16, 32]);
  for (const s of report.summaries) for (const word of s.words) tasks.addRow([s.language, word]);
  for (const ws of [turns, marks, tasks]) ws.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: ws.columnCount } };
  return new Blob([await workbook.xlsx.writeBuffer()], { type: EXCEL_TYPE });
}

function loadScript(file) {
  if (!scripts.has(file)) scripts.set(file, new Promise((resolve, reject) => {
    const el = document.createElement('script');
    el.src = new URL('./vendor/' + file, import.meta.url).href;
    el.onload = resolve;
    el.onerror = () => { el.remove(); scripts.delete(file); reject(new Error('Could not load the report writer. Reopen the app and try again.')); };
    document.head.appendChild(el);
  }));
  return scripts.get(file);
}

export async function downloadContent(report, format) {
  if (format === 'pdf') { await loadScript('pdfmake.min.js'); await loadScript('vfs_fonts.js'); return renderPdf(report, globalThis.pdfMake); }
  if (format === 'docx') { await loadScript('docx.js'); return renderWord(report, globalThis.docx); }
  if (format === 'xlsx') { await loadScript('exceljs.min.js'); return renderExcel(report, globalThis.ExcelJS); }
  throw new Error('Choose PDF, Word, or Excel.');
}
