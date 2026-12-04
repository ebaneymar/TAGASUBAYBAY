'use strict';
const { app, BrowserWindow, ipcMain, session, shell, Menu } = require('electron');
const fs = require('node:fs/promises');
const path = require('node:path');
const os = require('node:os');
const { pathToFileURL } = require('node:url');
const { autoUpdater } = require('electron-updater');
const APP_INDEX = path.join(__dirname, '..', 'dist', 'index.html');
const APP_URL = pathToFileURL(APP_INDEX).href;
const smoke = process.argv.includes('--smoke-test');
let mainWindow, projector, writeQueue = Promise.resolve(), updateDownloaded = false, lastUpdate;

if (smoke) app.setPath('userData', path.join(os.tmpdir(), 'tagasubaybay-smoke-' + process.pid));
app.setAppUserModelId('ph.tagasubaybay.reading');
const lock = app.requestSingleInstanceLock();
if (!lock) app.quit();
else app.on('second-instance', () => { if (mainWindow) { if (mainWindow.isMinimized()) mainWindow.restore(); mainWindow.focus(); } });

const recordsPath = () => path.join(app.getPath('userData'), 'reading-records.json');
function assertSender(event) {
  if (!mainWindow || event.sender !== mainWindow.webContents || String(event.senderFrame?.url || '').split(/[?#]/)[0] !== APP_URL) throw new Error('Untrusted app window.');
}
async function validate(value) {
  if (Buffer.byteLength(JSON.stringify(value)) > 30 * 1024 * 1024) throw new Error('The record file exceeds the supported size. Export older records before continuing.');
  const { validateBackup } = await import(pathToFileURL(path.join(__dirname, '..', 'dist', 'core.js')).href);
  validateBackup(value);
  if (value.active && (!value.active.attempt || !Array.isArray(value.active.queue) || !value.active.config)) throw new Error('Invalid active reading session.');
  return value;
}
async function readRecords() {
  const file = recordsPath();
  try { return { data: await validate(JSON.parse(await fs.readFile(file, 'utf8'))), recovered: false }; }
  catch (error) {
    if (error.code === 'ENOENT') return { data: null, recovered: false };
    try { return { data: await validate(JSON.parse(await fs.readFile(file + '.bak', 'utf8'))), recovered: true }; }
    catch { throw new Error('Hindi mabasa ang record file o ang recovery copy. Nananatili ang mga file; gamitin ang iyong exported backup.'); }
  }
}
async function writeRecords(value) {
  await validate(value);
  const file = recordsPath(); await fs.mkdir(path.dirname(file), { recursive: true });
  const tmp = file + '.tmp'; await fs.writeFile(tmp, JSON.stringify(value), { encoding: 'utf8', mode: 0o600 });
  // Maintain the previous complete record before an atomic replacement.
  try { await validate(JSON.parse(await fs.readFile(file, 'utf8'))); await fs.copyFile(file, file + '.bak'); }
  catch (error) { if (error.code !== 'ENOENT') console.warn('Kept existing recovery copy.'); }
  await fs.rename(tmp, file); return { saved: true };
}
function safeExternal(url) {
  try { const u = new URL(url); if (u.protocol === 'https:' && u.hostname === 'github.com' && u.pathname.startsWith('/ebaneymar/TAGASUBAYBAY/')) shell.openExternal(u.href); } catch { /* Ignore unknown protocols. */ }
}
function secureWindow(win) {
  win.webContents.setWindowOpenHandler(({ url }) => { safeExternal(url); return { action: 'deny' }; });
  win.webContents.on('will-navigate', (event, url) => { if (url.split(/[?#]/)[0] !== APP_URL) { event.preventDefault(); safeExternal(url); } });
  win.webContents.on('will-attach-webview', event => event.preventDefault());
}
function sendUpdate(value) { lastUpdate = value; if (mainWindow && !mainWindow.isDestroyed()) mainWindow.webContents.send('updates:status', value); }
function configureUpdater() {
  autoUpdater.autoDownload = false;
  autoUpdater.autoInstallOnAppQuit = false;
  autoUpdater.allowPrerelease = false;
  autoUpdater.allowDowngrade = false;
  autoUpdater.setFeedURL({ provider: 'github', owner: 'ebaneymar', repo: 'TAGASUBAYBAY' });
  autoUpdater.on('checking-for-update', () => sendUpdate({ status: 'checking' }));
  autoUpdater.on('update-available', info => sendUpdate({ status: 'available', version: info.version }));
  autoUpdater.on('update-not-available', () => sendUpdate({ status: 'none' }));
  autoUpdater.on('download-progress', info => sendUpdate({ status: 'downloading', percent: info.percent }));
  autoUpdater.on('update-downloaded', info => { updateDownloaded = true; sendUpdate({ status: 'downloaded', version: info.version }); });
  autoUpdater.on('error', error => { console.error('Updater:', error.message); sendUpdate({ status: 'error', message: 'Hindi ma-access ang GitHub update. Suriin ang internet at kung may published release na.' }); });
}

app.whenReady().then(async () => {
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    { label: 'TAGASUBAYBAY', submenu: [{ role: 'about' }, { type: 'separator' }, { role: 'quit' }] },
    { label: 'Edit', submenu: [{ role: 'undo' }, { role: 'redo' }, { type: 'separator' }, { role: 'cut' }, { role: 'copy' }, { role: 'paste' }, { role: 'selectAll' }] },
    { label: 'View', submenu: [{ role: 'togglefullscreen' }, { role: 'resetZoom' }, { role: 'zoomIn' }, { role: 'zoomOut' }] }
  ]));
  mainWindow = new BrowserWindow({ width: 1440, height: 940, minWidth: 760, minHeight: 650, backgroundColor: '#e6f4ff', title: 'TAGASUBAYBAY', icon: path.join(__dirname, '..', 'dist', 'assets', 'icon-512.png'), show: !smoke, webPreferences: { preload: path.join(__dirname, 'preload.cjs'), contextIsolation: true, nodeIntegration: false, sandbox: true, webSecurity: true } });
  secureWindow(mainWindow);
  session.defaultSession.setPermissionRequestHandler((contents, permission, callback, details) => {
    callback(contents === mainWindow.webContents && String(details.requestingUrl || contents.getURL()).split(/[?#]/)[0] === APP_URL && permission === 'media' && details.mediaTypes?.every(t => t === 'audio'));
  });
  ipcMain.handle('records:load', event => { assertSender(event); return readRecords(); });
  ipcMain.handle('records:save', (event, value) => { assertSender(event); const pending = writeQueue.then(() => writeRecords(value)); writeQueue = pending.catch(() => {}); return pending; });
  ipcMain.handle('projector:open', event => {
    assertSender(event);
    if (projector && !projector.isDestroyed()) { projector.focus(); return; }
    projector = new BrowserWindow({ width: 1280, height: 850, title: 'TAGASUBAYBAY · Learner Display', autoHideMenuBar: true, backgroundColor: '#fff', webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true } });
    secureWindow(projector); projector.loadFile(APP_INDEX, { query: { projector: '1' } });
  });
  ipcMain.handle('updates:check', async event => {
    assertSender(event);
    if (!app.isPackaged) { sendUpdate({ status: 'error', message: 'GitHub updates ay para sa naka-package na Windows app.' }); return; }
    return autoUpdater.checkForUpdates().then(() => ({ checked: true }));
  });
  ipcMain.handle('updates:download', async event => { assertSender(event); await autoUpdater.downloadUpdate(); return { downloaded: true }; });
  ipcMain.handle('updates:install', async event => {
    assertSender(event); if (!updateDownloaded) throw new Error('Wala pang na-download na update.');
    await writeQueue;
    const saved = await readRecords(); if (saved.data?.active) throw new Error('Tapusin muna ang kasalukuyang reading session.');
    setImmediate(() => autoUpdater.quitAndInstall(true, true)); return { installing: true };
  });
  configureUpdater();
  mainWindow.webContents.on('did-finish-load', () => { if (lastUpdate) sendUpdate(lastUpdate); });
  if (smoke) {
    let restarts = 0, downloads = 0;
    autoUpdater.checkForUpdates = async () => autoUpdater.emit('update-available', { version: 'test' });
    autoUpdater.downloadUpdate = async () => {
      downloads++;
      autoUpdater.emit('download-progress', { percent: 50 });
      autoUpdater.emit('update-downloaded', { version: 'test' });
    };
    autoUpdater.quitAndInstall = (silent, reopen) => {
      if (silent && reopen) restarts++;
    };
    mainWindow.webContents.once('did-finish-load', async () => {
      try {
        // Verify the actual packaged renderer and preload bridge, without saving
        // classroom data or depending on an internet connection.
        let ready = false;
        for (let i = 0; i < 50; i++) {
          ready = await mainWindow.webContents.executeJavaScript("Boolean(document.querySelector('.shell') && window.tagasubaybay && document.querySelector('[data-action=setup]'))");
          if (ready) break;
          await new Promise(resolve => setTimeout(resolve, 100));
        }
        if (!ready) throw new Error('The packaged reading app did not become ready.');
        const formats = await mainWindow.webContents.executeJavaScript(`(async () => {
          const reports = await import(new URL('./reports.js', location.href).href);
          const report = reports.buildStudentReport({ id: 'smoke', name: 'Test Reader' }, '', [], 'Both');
          const checked = [];
          for (const format of ['pdf', 'docx', 'xlsx']) {
            const blob = await reports.downloadContent(report, format);
            const header = new Uint8Array(await blob.slice(0, 2).arrayBuffer());
            const expected = format === 'pdf' ? [37, 80] : [80, 75];
            if (blob.size < 500 || !expected.every((byte, i) => header[i] === byte)) throw new Error('Invalid packaged ' + format + ' report.');
            checked.push(format);
          }
          return checked.join(', ');
        })()`);
        console.log('Packaged offline report writers:', formats);
        await mainWindow.webContents.executeJavaScript(`(async () => {
          const find = selector => document.querySelector(selector);
          const press = (key, repeat = false) => window.dispatchEvent(new KeyboardEvent('keydown', {
            key, code: key === ' ' ? 'Space' : key, repeat, cancelable: true, bubbles: true
          }));
          const delay = () => new Promise(resolve => setTimeout(resolve, 200));
          const elapsedSeconds = () => {
            const [minutes, seconds] = find('#timerDisplay').textContent.split(':').map(Number);
            return minutes * 60 + seconds;
          };
          const expect = (ok, message) => { if (!ok) throw new Error('Reading timer: ' + message); };
          const pixels = selector => parseFloat(getComputedStyle(find(selector)).fontSize);
          await find('.launch-logo').decode();
          if (!find('.launch-logo').naturalWidth) throw new Error('The reading crest did not load offline.');
          const expectWord = (word, correct, action) => {
            expect(find('.focus-word')?.textContent === word, 'unexpected word while expecting ' + word);
            expect(find('#correctTotal')?.textContent === String(correct), 'incorrect score for ' + word);
            expect(find('#startPauseButton')?.textContent.includes(action), 'expected ' + action);
          };
          find('[data-action=setup]').click();
          const form = find('#setupForm');
          form.elements.lessonId.value = 'custom';
          form.elements.lessonId.dispatchEvent(new Event('change', { bubbles: true }));
          form.elements.customTitle.value = 'Timer check';
          form.elements.customText.value = 'isa dalawa\\ntatlo';
          form.requestSubmit();
          await delay();
          press('ArrowRight');
          expectWord('isa', 0, 'Start timer');
          const initialWordSize = pixels('.focus-word');
          find('[data-action=font-up]').click();
          expect(pixels('.focus-word') === initialWordSize + 4, 'A+ did not enlarge the single word');
          expectWord('isa', 0, 'Start timer');
          expect(find('#timerDisplay').textContent === '00:00.0', 'first reader started automatically');
          press(' ');
          await delay();
          press('ArrowLeft');
          press(' ');
          const pausedTime = elapsedSeconds();
          expect(pausedTime > 0, 'Space did not start the timer');
          press(' ', true);
          press('ArrowRight');
          await delay();
          expectWord('dalawa', 1, 'Resume timer');
          find('[data-action=font-down]').click();
          expect(pixels('.focus-word') === initialWordSize, 'A− did not shrink the single word');
          expect(elapsedSeconds() === pausedTime, 'elapsed time changed during pause');
          press(' ');
          expectWord('dalawa', 1, 'Pause timer');
          expect(elapsedSeconds() >= pausedTime, 'resuming with Space reset the elapsed time');
          find('#startPauseButton').click();
          expectWord('dalawa', 1, 'Resume timer');
          find('#startPauseButton').click();
          expectWord('dalawa', 1, 'Pause timer');
          press('ArrowRight');
          press('ArrowUp');
          expectWord('tatlo', 0, 'Start timer');
          expect(find('#timerDisplay').textContent === '00:00.0', 'next reader started automatically');
          press(' ');
          await delay();
          find('.focus-nav [data-view=home]').click();
          expect(find('[data-action=resume]') && find('[data-action=setup]'), 'Home must offer both reading choices');
          find('[data-action=setup]').click();
          const nextForm = find('#setupForm');
          nextForm.querySelector('[value=whole]').click();
          expect(nextForm.elements.scoring.value === 'passage', 'Whole passage selected the wrong display');
          nextForm.elements.lessonId.value = 'custom';
          nextForm.elements.lessonId.dispatchEvent(new Event('change', { bubbles: true }));
          nextForm.elements.customTitle.value = 'Passage check';
          nextForm.elements.customText.value = 'May pulang payong.\\nBasa ang daan.';
          nextForm.requestSubmit();
          expect(find('.focus-passage')?.children.length === 2, 'the full passage should show both paragraphs');
          expect(find('.focus-passage mark')?.textContent === 'May', 'the first word should be highlighted');
          const initialPassageSize = pixels('.focus-passage');
          press(' ');
          press('ArrowRight');
          find('[data-action=font-down]').click();
          expect(pixels('.focus-passage') === initialPassageSize - 2, 'A− did not shrink the whole passage');
          expect(find('#startPauseButton').textContent.includes('Pause timer'), 'resizing paused a running reader');
          expect(find('.focus-passage mark')?.textContent === 'pulang', 'scoring hid the full passage');
          find('.focus-nav [data-view=home]').click();
          find('[data-action=resume]').click();
          expect(find('.focus-passage mark')?.textContent === 'pulang' && find('#startPauseButton').textContent.includes('Resume'), 'Home lost the paused passage');
          expect(pixels('.focus-passage') === initialPassageSize - 2, 'Home lost the saved passage size');
          find('[data-action=switch-display]').click();
          expect(pixels('.focus-word') === initialWordSize, 'word and passage sizes must be independent');
          expectWord('pulang', 0, 'Resume timer');
          find('.focus-nav [data-view=home]').click();
          find('#pausedSession').selectedIndex = 1;
          find('[data-action=resume]').click();
          expectWord('tatlo', 0, 'Resume timer');
          find('.focus-nav [data-view=home]').click();
          find('[data-view=settings]').click();
          find('[data-action=check-update]').click();
          for (let i = 0; !find('[data-action=apply-update]') && i < 50; i++) await delay();
          find('[data-action=apply-update]').click();
          for (let i = 0; !find('#updateStatus')?.textContent.includes('Restarting') && i < 50; i++) await delay();
        })()`);
        for (let i = 0; !restarts && i < 50; i++) await new Promise(resolve => setTimeout(resolve, 100));
        const stored = (await readRecords()).data;
        if (downloads !== 1 || restarts !== 1 || stored.active || stored.pausedSessions.length !== 2
          || !stored.pausedSessions.some(s => s.attempt.scoring === 'words' && s.attempt.wordMarks[0] === 'incorrect')) {
          throw new Error('Update and restart must save both readings, download once, and request one silent relaunch.');
        }
        console.log('TAGASUBAYBAY_SMOKE_OK'); app.exit(0);
      } catch (error) { console.error(error.message); app.exit(1); }
    });
  }
  await mainWindow.loadFile(APP_INDEX);
}).catch(error => { console.error(error); app.exit(1); });
app.on('window-all-closed', () => app.quit());
