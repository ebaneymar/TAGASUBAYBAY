# Run on a fresh Windows CI worker, where the previous public app can be installed per user.
$ErrorActionPreference = 'Stop'
$baseline = '1.2.1'
$version = (Get-Content package.json -Raw | ConvertFrom-Json).version
$lab = Join-Path $env:RUNNER_TEMP 'TAGASUBAYBAY upgrade check'
New-Item -ItemType Directory -Path $lab -Force | Out-Null
$oldName = "TAGASUBAYBAY-Setup-$baseline-x64.exe"
gh release download "v$baseline" --repo $env:GITHUB_REPOSITORY --pattern $oldName --pattern SHA256SUMS.txt --dir $lab --clobber
if ($LASTEXITCODE -ne 0) { throw 'Could not download the previous public release.' }
$oldSetup = Join-Path $lab $oldName
$expected = ((Get-Content (Join-Path $lab 'SHA256SUMS.txt') | Where-Object { $_.EndsWith("  $oldName") }) -split '\s+')[0]
if ((Get-FileHash $oldSetup -Algorithm SHA256).Hash -ne $expected) { throw 'Invalid previous release checksum.' }

function Wait-Installer($process) {
  if (!$process.WaitForExit(120000)) { $process.Kill(); throw 'Update waited for interaction or stalled.' }
  if ($process.ExitCode -ne 0) { throw "Installer exited with code $($process.ExitCode)." }
}

$installDir = Join-Path $lab 'installed'
Wait-Installer (Start-Process -FilePath $oldSetup -ArgumentList "/S /D=$installDir" -PassThru)
$exe = Join-Path $installDir 'TAGASUBAYBAY.exe'
if (!(Test-Path $exe)) { throw 'Previous app missing from its custom install location.' }
try {
  $records = Join-Path $env:APPDATA 'TAGASUBAYBAY\reading-records.json'
  $env:TAGASUBAYBAY_FIXTURE = $records
  @'
import fs from 'node:fs';
import path from 'node:path';
import { initialData } from './web/data.js';
const db = initialData();
db.appVersion = '1.2.1';
delete db.pausedSessions;
db.school = 'Upgrade verification classroom';
db.attempts.push({ id: 'saved-test-turn', studentId: 'sample-maria', studentName: 'Maria Santos', classId: 'sample-class',
  lessonTitle: 'Reading check', language: 'Filipino', mode: 'practice', text: 'ako ay', date: '2026-12-01T01:00:00Z',
  status: 'completed', elapsedMs: 4000, wordMarks: ['correct','incorrect'], errors: [], lastWordIndex: 1, answers: [], questions: [] });
fs.mkdirSync(path.dirname(process.env.TAGASUBAYBAY_FIXTURE), { recursive: true });
fs.writeFileSync(process.env.TAGASUBAYBAY_FIXTURE, JSON.stringify(db));
'@ | node --input-type=module
  if ($LASTEXITCODE -ne 0) { throw 'Could not seed the reading record.' }
  # Wait for the actual old window, then use the normal Windows close path.
  $oldApp = Start-Process $exe -PassThru
  $ready = $oldApp.WaitForInputIdle(30000)
  if (!$ready) { throw 'Previous app failed to start.' }
  $deadline = (Get-Date).AddSeconds(30)
  while (!$oldApp.HasExited -and !$oldApp.CloseMainWindow() -and (Get-Date) -lt $deadline) { Start-Sleep -Milliseconds 250; $oldApp.Refresh() }
  if (!$oldApp.WaitForExit(30000)) { throw 'Previous app did not close.' }

  # 1.2.1 calls quitAndInstall(false, true), which sends these flags without /S.
  $setup = (Resolve-Path "release/TAGASUBAYBAY-Setup-$version-x64.exe").Path
  Wait-Installer (Start-Process -FilePath $setup -ArgumentList '--updated','--force-run' -PassThru)
  $deadline = (Get-Date).AddSeconds(45)
  do {
    $main = @(Get-CimInstance Win32_Process -Filter "Name = 'TAGASUBAYBAY.exe'" | Where-Object {
      $_.ExecutablePath -eq $exe -and $_.CommandLine -match '--updated' -and $_.CommandLine -notmatch '--type='
    })
    if ($main.Count) { break }
    Start-Sleep -Milliseconds 500
  } while ((Get-Date) -lt $deadline)
  if ($main.Count -ne 1) { throw 'Expected one automatically reopened app at the original install path.' }
  $running = Get-Process -Id $main[0].ProcessId
  if (!$running.WaitForInputIdle(30000)) { throw 'The reopened app did not become ready.' }
  $installed = (Get-Item $exe).VersionInfo
  if ("$($installed.FileMajorPart).$($installed.FileMinorPart).$($installed.FileBuildPart)" -ne $version) { throw 'Wrong reopened app version.' }
  $data = Get-Content $records -Raw | ConvertFrom-Json
  if ($data.school -ne 'Upgrade verification classroom' -or $data.attempts[0].id -ne 'saved-test-turn' -or $data.attempts[0].wordMarks[1] -ne 'incorrect') { throw 'Reading records changed during the upgrade.' }
  Write-Host "Verified silent $baseline -> $version upgrade, automatic relaunch, and saved word scores."
} finally {
  Get-Process -Name TAGASUBAYBAY -ErrorAction SilentlyContinue | Where-Object { $_.Path -eq $exe } | Stop-Process -Force
}
