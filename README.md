# TAGASUBAYBAY

An offline reading coach and teacher-led literacy tracker for English and Filipino.

## Open the reading tracker

[Open TAGASUBAYBAY in your browser](https://ebaneymar.github.io/TAGASUBAYBAY/). Choose **Simulan ang Pagbasa** to start a session. Learner records stay in the browser profile on that device. Use **Mga Setting → Backup** to move a class between devices or between the website and the Windows app.

## Use the Windows app

Download the latest **TAGASUBAYBAY-Setup-…-x64.exe** from [GitHub Releases](https://github.com/ebaneymar/TAGASUBAYBAY/releases/latest) and run it. The installer includes the Windows runtime and all app assets.

The ZIP is a portable alternative. Extract the whole folder and open **TAGASUBAYBAY.exe**. Keep the resources folder and supporting DLLs beside it.

Create your class, add a passage, and choose **Simulan ang Pagbasa**. Press **Space** to start/pause, **↑** to count an error, **→** when the passage is complete, and **↓** for absent/unable/not-yet-assessed. Tap individual words to locate errors. **Z** undoes a mark and **S** records a self-correction. **←** opens the previous saved learner record. **R** offers to restart the current unsaved attempt.

For unfinished reading, select the last word reached before saving. Comprehension questions can be correct, incorrect, or not asked. Task scores and the reading profile are teacher-entered fields.

## Data and updates

Desktop records are stored in Electron's per-user application data directory, outside the program files. Writes are serialized and replaced atomically; a previous valid copy is retained. Lesson audio is stored in the app's browser profile. The updater does not package or upload classroom records.

**Settings → Backup** exports records, classes, passages, and lesson audio. Restore adds missing records by stable ID and preserves existing records. Use backup/restore when moving to another laptop. The active unsaved attempt is excluded from an exported backup; it is otherwise autosaved locally and restored paused after a restart.

**Settings → Check for Updates → Download Update → Install and restart.** Installation waits until the active session is finished. No embedded GitHub token is used. The release repository must be public for anonymous update checks.

## Reading scores

- Words are whitespace-separated items. Hyphenated words remain one item. The source text is preserved.
- A located word error counts once. Linking an unlocated keyboard error to a word consumes that existing error rather than adding another. Self-corrected events are retained but do not count as errors.
- Attempted-word accuracy = correct attempted words / words attempted.
- Whole-passage correct share = correct attempted words / full passage words.
- CWPM = correct attempted words × 60 / elapsed seconds.
- Unreached words are shown separately. This tracker does not silently turn them into word-reading errors.
- Absent, unable, and not-yet-assessed records do not receive a reading rate or accuracy score.
- Comparisons require the same learner, exact passage, language, mode, assistance flag, and time limit. Official text difficulty, test administration, and any official CRLA interpretation remain with the teacher and chosen tool/version.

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
