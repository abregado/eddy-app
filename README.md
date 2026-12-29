# Eddy

A logbook that parents can fill in with one hand. It comes in two forms, made from the same files:

- **On GitHub Pages**, to try it out: entries stay in the browser they were typed into. There is no server and no sync.
- **On your own server**, such as a Synology NAS: entries are saved on the phone first and then synced between all devices that were allowed.

Plain JavaScript and CSS, no build step and no libraries.

How to install and use Eddy on a Synology NAS is in the manual, in [German](manual/anleitung.md) and [English](manual/manual.md). From version 1.0.0 on, it is also at https://abregado.github.io/eddy-app/manual/.

## Run it locally

Serve the `web/` folder with any static server and open the address it prints, for example:

    npx serve web

Opening `index.html` directly from the disk does not work, because browsers block JavaScript modules there.

## Run the server locally

This needs Node 26 or newer, and nothing else:

    cd server
    npm start

Then open http://localhost:8080. The data goes to `server/data`, which git ignores. The setup code for the first device is printed in the terminal.

Tests: `npm test` in `server/`. With Docker, `docker build -t eddy .` and then `sh server/test/container.sh eddy` tests the real container.

## Publish GitHub Pages

Every push to `main` publishes `web/` through `.github/workflows/pages.yml`. This needs one setting, once: **Settings > Pages > Build and deployment > Source: GitHub Actions**.

## The manual on the web

The manual is written in `manual/anleitung.md` and `manual/manual.md`. Both have the same structure, so change both. Two commands in `server/` turn them into web pages:

- `npm run manual` makes a preview. Open `manual/preview/index.html` to look at it. Git ignores this folder.
- `npm run manual publish` makes the real pages in `web/manual/` and lists them in `web/sw.js`. The next push to `main` publishes them next to the demo, so **only run it as part of a release**. Never edit `web/manual/` by hand.

## Where things are

| File | What it holds |
| --- | --- |
| `web/js/events.js` | The event types as data. A new event type is a new entry here. |
| `web/js/icons.js` | The icons |
| `web/js/text.js` | All other wording, German and English side by side |
| `web/js/widgets.js` | The input widgets: clock, buttons, checkbox, duration wheels, notes |
| `web/js/describe.js` | Puts an entry into words |
| `web/js/report.js` | The layout of the PDF report |
| `web/js/stats.js` | Mean, variance, trend, forecast and correlation |
| `web/js/pdf.js` | A small PDF writer, so that reports work offline and without a library |
| `web/js/statistics.js` | The statistics screen and its charts |
| `web/js/picture.js` | Reads from a picture when it was taken |
| `web/js/sheet.js` | Reads and writes the parents' spreadsheet as CSV, and finds what is already there |
| `web/js/exchange.js` | The screen for import and export |
| `web/js/demo.js` | Made-up entries for trying reports out. They are never saved, and the app from the server does not offer them. |
| `web/js/store.js` | Saving to IndexedDB |
| `web/js/config.js` | Says whether there is a server. Off here, and turned on by the server when it hands out the app. |
| `web/js/sync.js` | Talks to the server |
| `web/js/pull.js` | Pull down and hold to refresh |
| `web/js/devices.js` | The part of the Config screen for devices, backup and version |
| `web/js/app.js` | The screens and the step-by-step flow |
| `web/sw.js` | Offline copy. A new file in `web/` must be added to its `FILES` list. |
| `web/manual/` | The published manual, made by `manual/build.js`. It is not part of the container. |
| `manual/` | The text, pictures and look of the manual |
| `server/src/migrations.js` | The database layout, and every change to it |
| `server/src/database.js` | Opening, updating, backup and restore |
| `server/src/sync.js` | Which version of an entry wins |
| `server/src/devices.js` | Setup code, allowing and locking out |
| `server/compose.yaml` | How to run the container on a NAS |

## Test and publish a version of the server

| Stage | Where | Version |
| --- | --- | --- |
| 1. Quick check | Your PC, with `npm start` | None needed |
| 2. Test version | Your own NAS, with made-up entries only | `1.1.0-beta.1`, then `1.1.0-beta.2` and so on |
| 3. Release | Everybody's NAS | `1.1.0` |

A tag starts `.github/workflows/server.yml`, which runs all tests and publishes the container only if they pass. Never move a tag that was published. If the tests failed, nothing was published: delete the tag, fix the problem and tag again.

After the very first time, make the container public once on GitHub: **your profile > Packages > eddy-app > Package settings > Change visibility**.

### 1. Check it on your PC

Run `npm start` and `npm test` in `server/`, see [Run the server locally](#run-the-server-locally).

### 2. Try a test version on your NAS

1. If the database layout has to change, add a migration at the end of `server/src/migrations.js`. Never edit one that was released.
2. Set `version` in `server/package.json` to the next test version, such as `1.1.0-beta.1`.
3. Run `npm run sample -- --replace` in `server/`. It saves a sample database, and every later version is tested against it. All test versions of 1.1.0 share the sample of 1.1.0.
4. Commit, create the tag and push **only the tag**: `git tag v1.1.0-beta.1` and `git push origin v1.1.0-beta.1`. The tag takes its commits along.
5. When the workflow is done, set the version in the project in Container Manager to `1.1.0-beta.1` and build it again, as in a normal update.

GitHub marks test versions as pre-releases, so **Check for updates** never offers them. The web manual does not change either.

Pushing only the tag leaves `main` on GitHub, and with it the public demo, at the last release. If you push `main` as well, the demo shows the unfinished version. The servers of other people do not change.

**The data on your NAS:** the database only remembers how many migrations it has had. If you change or remove a migration that an earlier test version already ran, your NAS does not run it again, and its data no longer fits. Then go back to the data from before the first test version:

1. Before the first test version, tap **Back up now**, and copy that backup from `backups/` to a folder outside the data folder. Old backups are deleted after a while.
2. Copy it into `restore/`, set the new test version in Container Manager and build the project again. This also repeats the update that everybody else will get.
3. Connect your devices again, see below. They send all their entries again, including those from the test versions.

Do this once with the last test version before every release that has a new migration.

### 3. Publish the release

1. Set `version` in `server/package.json` to `1.1.0`. Apart from this and the manual, release the same code as the last test version.
2. Put the new version into the `image` lines of both manuals and run `npm run manual publish` in `server/`. It stops if the versions differ.
3. Commit, create the tag and push **only the tag**: `git tag v1.1.0` and `git push origin v1.1.0`. This tests everything and publishes the container.
4. When the workflow is done, push the rest: `git push origin main`. This publishes the demo and the web manual. In this order, they never show a version whose tests failed.

For a release, the tests also check that the web manual is there and up to date. From then on, **Check for updates** offers the version to everybody, and there can be no more test versions of it.

## The data folder on the NAS

| Name | What it is |
| --- | --- |
| `eddy.db` | All entries |
| `backups/` | One backup every night, and one before every update and restore. 14 nights and 12 months are kept. |
| `restore/` | Copy one backup in here and restart the container to restore it. The current data is backed up first. Afterwards no device has access, see below. |
| `setup-code.txt` | The code for the first device, also after a restore. It is only there while it is needed. |
| `new-setup-code` | Create a folder with this name and restart the container to get a new code, if every allowed phone is lost. |

Restoring brings back the server's data and takes access away from every device, because the list in a backup may be older than a lock. To connect again:

1. Open `setup-code.txt` and enter the code on the first device, in **Config** (**Einstellungen** in German).
2. On every other device, tap **Connect** without a code, and allow it on the first one if the numbers match.

Entries on the phones are kept the whole time, including ones that were not sent yet. Once a phone is allowed it sends everything it has, so newer entries and newer deletions come back too.

A device that was locked out stays locked out if the current database can still be used, or if the lock is in the backup. Otherwise the server no longer knows it, and it can ask for access like any new device. Only allow a device that you know and that shows the same number.
