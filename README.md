# TAGASUBAYBAY

An offline reading coach and teacher-led literacy tracker for English and Filipino.

## Open the reading tracker

[Open TAGASUBAYBAY in your browser](https://ebaneymar.github.io/TAGASUBAYBAY/). Choose **Start**, select a class passage or paste your own lines, and choose **Start session**. The home screen also opens **Settings** and **Student Progress**. Learner records stay in the browser profile on that device. Use **Settings → Backup and restore** to move a class between devices or between the website and the Windows app.

## Use the Windows app

For an installed copy, open **Settings → Check for Updates**. Choose **Update & restart** when a version is available. The app downloads it, closes, and reopens. Versions through 1.2.1 have separate **Download update** and **Install and restart** buttons.

For a first installation on a new computer, use the Windows setup file from [GitHub Releases](https://github.com/ebaneymar/TAGASUBAYBAY/releases/latest).

The ZIP is a portable alternative. Extract the whole folder and open **TAGASUBAYBAY.exe**. Keep the resources folder and supporting DLLs beside it.

## Run a reading session

**One line per student** is the default. Each nonblank row is one turn. Readers and lines rotate in order until everyone has read and every line is covered. The presentation shows one word at a time, the current and next readers, elapsed time, and the current reader’s correct-word count.

| Key | Action |
| --- | --- |
| Left arrow | Mark the word correct and advance |
| Right arrow | Mark the word incorrect and advance |
| Up arrow | Mark the word as not read properly and advance |
| Space | Start the current reader’s timer, then pause or resume it |
| Z | Undo the previous mark in the current turn |
| Down arrow | Open attendance or skip options |

The first word appears with the stopwatch at zero. Press **Space** or select **Start timer** when that learner begins. Pausing holds the elapsed time, current word, and score. Every new reader and missed-word practice turn waits for its own start.

Five words take five scoring presses. The last mark saves the line and brings up the next reader. Open **Controls** for touch buttons, early finish, or a separate learner display. Scoring keys also work on that display. An interrupted session resumes on the same word with the timer paused.

Choose **Whole passage** to show the whole text with the current word highlighted. Each arrow scores one word and advances the highlight. Choose **Show one word** or **Show passage** to switch views during a turn. For independent annotations, choose **Full text with teacher annotation** in **Show on screen**.

**Home** pauses the clock and saves the current reader, word, and marks. Choose **Continue reading** to pick up there or **Start new reading** to use another passage. When several readings are paused, choose one from **Saved readings**.

Use **A−** or **A+** in the top-center reading toolbar to change the displayed text size. The learner display follows immediately. Passage and single-word sizes are remembered separately on the device, including after reopening the app. Both settings are also available under **Settings → School and reading display**.

## Student progress and reports

Open **Student Progress**, select a learner, then choose **Filipino** or **English**. **Missed-word practice** collects words marked incorrect or not read properly. Practice opens those words for the same learner. A correct response in that practice clears the word from the assignment. The original reading result stays in the history.

**Download report** creates a PDF for printing, an editable Word document (.docx), or an Excel workbook (.xlsx). Select one language or both. Reports include timed reading history, word-level marks, and outstanding practice. Excel has separate sheets for the learner summary, reading turns, word results, and practice tasks. Earlier full-text records include their original totals and any individual errors the teacher recorded. Report generation runs on the device.

## Data and updates

Desktop records are stored in Electron's per-user application data directory, outside the program files. Writes are serialized and replaced atomically; a previous valid copy is retained. Lesson audio is stored in the app's browser profile. The updater does not package or upload classroom records.

**Settings → Backup and restore** exports records, classes, passages, and lesson audio. Restore adds missing records by stable ID and preserves existing records. Use backup/restore when moving to another laptop. The active unsaved attempt is excluded from an exported backup; it is otherwise autosaved locally and restored paused after a restart.

**Settings → Check for Updates → Update & restart.** The app saves before it closes. If you start reading during a download, go Home to pause, then return to Settings to apply the downloaded update. The public GitHub release feed supplies updates.

## Reading scores

- Words are whitespace-separated items. Hyphenated words remain one item. The source text is preserved.
- In full-text mode, a located word error counts once. Linking an unlocated keyboard error to a word consumes that existing error rather than adding another. Self-corrected events are retained but do not count as errors.
- Attempted-word accuracy = correct attempted words / words attempted.
- Whole-passage correct share = correct attempted words / full passage words.
- CWPM = correct attempted words × 60 / elapsed seconds.
- Unreached words are shown separately. This tracker does not silently turn them into word-reading errors.
- Absent, unable, and not-yet-assessed records do not receive a reading rate or accuracy score.
- Comparisons require the same learner, exact passage, language, mode, scoring display, assistance flag, and time limit. Official text difficulty, test administration, and any official CRLA interpretation remain with the teacher and chosen tool/version.

Included texts are original practice content. They are not a copy of an official CRLA test. English and Filipino results are kept separate. The optional expression rating is a teacher observation, not a validated CRLA scoring rubric.

## Development

Use Node.js 24 and npm:

```sh
npm ci
npm test
npm run build
npm start
```

`web/` is the offline browser app, `desktop/` is the isolated Electron shell, and `dist/` is the generated web distribution. No CDN or remote script is required for reading. The PWA caches its own assets after first opening over HTTPS; the install control depends on browser support. A simple file open is not a PWA installation.

On Windows, `npm run pack:win` builds the installer and portable ZIP. GitHub Actions runs the core tests, builds both formats, and launches the packaged app with `--smoke-test` before publishing versioned releases. Release assets include `latest.yml` and blockmap metadata for `electron-updater`.

The Pages workflow runs the tests, copies the built website to the `gh-pages` branch, and requests a Pages build when web changes reach `main`. The publishing source in **Settings → Pages** is **Deploy from a branch → gh-pages → /(root)**.

## Release a new version

1. Update the version in `package.json`, `web/core.js`, and the cache name in `web/sw.js`.
2. Update `RELEASE_NOTES.md` and run `npm install --package-lock-only`, tests, and the build.
3. Push to `main`. The Windows workflow publishes a new `vVERSION` release only after successful checks. Existing release assets are never overwritten.

The updater feed is `ebaneymar/TAGASUBAYBAY`. If the repository is renamed, update `package.json` and `desktop/main.cjs` together and distribute a matching release.
