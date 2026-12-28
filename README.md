# Eddy

A logbook that parents can fill in with one hand. It comes in two forms, made from the same files:

- **On GitHub Pages**, to try it out: entries stay in the browser they were typed into. There is no server and no sync.
- **On your own server**, such as a Synology NAS: entries are saved on the phone first and then synced between all devices that were allowed.

Plain JavaScript and CSS, no build step and no libraries.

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
| `web/js/demo.js` | Made-up entries for trying reports out. They are never saved. |
| `web/js/store.js` | Saving to IndexedDB |
| `web/js/config.js` | Says whether there is a server. Off here, and turned on by the server when it hands out the app. |
| `web/js/sync.js` | Talks to the server |
| `web/js/pull.js` | Pull down and hold to refresh |
| `web/js/devices.js` | The screen for devices, backup and version |
| `web/js/app.js` | The screens and the step-by-step flow |
| `web/sw.js` | Offline copy. A new file in `web/` must be added to its `FILES` list. |
| `server/src/migrations.js` | The database layout, and every change to it |
| `server/src/database.js` | Opening, updating, backup and restore |
| `server/src/sync.js` | Which version of an entry wins |
| `server/src/devices.js` | Setup code, allowing and locking out |
| `server/compose.yaml` | How to run the container on a NAS |

## Publish a version of the server

1. If the database layout has to change, add a migration at the end of `server/src/migrations.js`. Never edit one that was released.
2. Raise `version` in `server/package.json`.
3. Run `npm run sample` in `server/`. It saves a sample database of this version, and every later version is tested against it.
4. Commit, then create and push the tag: `git tag v0.1.0` and `git push origin v0.1.0`.

`.github/workflows/server.yml` then runs all tests and publishes the container only if they pass. After the very first time, make the container public once on GitHub: **your profile > Packages > eddy-app > Package settings > Change visibility**.

## The data folder on the NAS

| Name | What it is |
| --- | --- |
| `eddy.db` | All entries |
| `backups/` | One backup every night, and one before every update and restore. 14 nights and 12 months are kept. |
| `restore/` | Copy one backup in here and restart the container to restore it. The current data is backed up first. |
| `setup-code.txt` | The code for the first device. It is only there while it is needed. |
| `new-setup-code` | Create a folder with this name and restart the container to get a new code, if every allowed phone is lost. |

Restoring brings back the server's data. Phones then send everything they have, so newer entries and newer deletions come back too.
