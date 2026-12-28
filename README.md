# Eddy

A logbook that parents can fill in with one hand. This is a UX prototype: entries are saved only in the browser they were typed into. There is no server, no sync and no backup yet.

Plain JavaScript and CSS, no build step.

## Run it locally

Serve the `web/` folder with any static server and open the address it prints, for example:

    npx serve web

Opening `index.html` directly from the disk does not work, because browsers block JavaScript modules there.

## Publish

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
| `web/js/app.js` | The screens and the step-by-step flow |
| `web/sw.js` | Offline copy. A new file in `web/` must be added to its `FILES` list. |
