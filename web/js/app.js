import { TYPES, EXAMPLES } from './events.js';
import { icon } from './icons.js';
import { text, fill, pick, escape, getLanguage, setLanguage, formatDuration, formatTime, formatDay, timeOf } from './text.js';
import { allFields, describe } from './describe.js';
import { demoEntries } from './demo.js';
import { buildReport } from './report.js';
import { SERVER } from './config.js';
import { statisticsHtml, startCharts, showNewest } from './statistics.js';
import { isoDay, periodOf } from './stats.js';
import * as exchange from './exchange.js';
import { fitsSheet, readSheet, writeSheet } from './sheet.js';
import * as devices from './devices.js';
import { startPull } from './pull.js';
import * as sync from './sync.js';
import * as store from './store.js';
import * as widgets from './widgets.js';

const app = document.querySelector('#app');
const installed = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;

let entries = [];
let deleted = []; // everything that was deleted, the latest first
let view = 'home'; // 'home', 'deleted', 'config', 'stats', 'sheet', 'report' or 'form'
let form = null; // { type, step, at, values, original, durationTouched }
let waitingWorker = null;
let registration = null; // of the service worker
let busy = false;

const isExample = (entry) => entry.example;
// Entries of a type that only a newer version of the app knows are kept, but not shown.
async function load() {
  const all = (await store.loadEntries()).filter((entry) => TYPES[entry.type]);
  entries = all.filter((entry) => !entry.deletedAt);
  deleted = all.filter((entry) => entry.deletedAt).sort((a, b) => b.deletedAt - a.deletedAt);
}
const KEEP_DELETED = 36e5; // how long a deleted entry can be brought back
const recentlyDeleted = () => deleted.filter((entry) => entry.deletedAt > Date.now() - KEEP_DELETED);
// Examples would mix with the real entries, and deleting everything would do so on every device.
const shared = () => SERVER && sync.state.status !== 'none';

// ---- Feedback ----

const selectorOf = (element) => Object.entries(element.dataset ?? {}).map(([key, value]) => `[data-${key}="${value}"]`).join('');
const pause = (time) => new Promise((done) => { setTimeout(done, time); });

// Buttons that wait for something show a spinner. They are remembered here, because the screen may be drawn again meanwhile.
const waiting = new Set();
const isWaiting = (button) => waiting.has(selectorOf(button));
function showWaiting() {
  for (const button of app.querySelectorAll('button[aria-busy]')) if (!isWaiting(button)) button.removeAttribute('aria-busy');
  for (const selector of waiting) app.querySelector(selector)?.setAttribute('aria-busy', 'true');
}
async function wait(button, work) {
  const selector = selectorOf(button);
  waiting.add(selector);
  showWaiting();
  try {
    await Promise.all([work(), pause(400)]); // long enough to be seen
  } finally {
    waiting.delete(selector);
    showWaiting();
  }
}

// The pressed look. :active is not used, because phones show it late or, for a quick tap, not at all.
let pressTimer;
const lift = () => { clearTimeout(pressTimer); app.querySelectorAll('.down').forEach((button) => button.classList.remove('down')); };
app.addEventListener('pointerdown', (event) => {
  lift();
  const button = event.target.closest('button');
  if (!button || !event.isPrimary || event.button) return;
  const press = () => button.classList.add('down');
  if (event.pointerType === 'touch') pressTimer = setTimeout(press, 60); // this may be the start of scrolling
  else press();
  button.addEventListener('pointerup', () => { clearTimeout(pressTimer); press(); pressTimer = setTimeout(lift, 120); }, { once: true });
});
document.addEventListener('pointercancel', lift);
document.addEventListener('pointerup', (event) => { if (!event.target.closest?.('.down')) lift(); });

// A tap is lost if its button is replaced between finger down and finger up, so redraw() waits for the finger.
let held = false;
let redrawAfter = false;
function letGo() {
  held = false;
  if (!redrawAfter) return;
  redrawAfter = false;
  redraw();
}
document.addEventListener('pointerdown', (event) => { if (event.isPrimary && event.button === 0) held = true; }, true);
for (const name of ['pointerup', 'pointercancel']) document.addEventListener(name, () => setTimeout(letGo, 50), true); // after the click
addEventListener('blur', letGo);

const pull = startPull(app, {
  allowed: () => view === 'home' || view === 'config',
  // Without a server there is still a newer version of the app to look for, and entries from another tab.
  async refresh() {
    letGo(); // the finger may still be holding, and new entries should show now
    const looking = Promise.race([registration?.update().catch(() => {}), pause(4000)]);
    if (SERVER) await sync.sync();
    else await looking;
    if (SERVER && view === 'config') await devices.load();
    await showFresh();
    if (!SERVER) return text('refreshed');
    const { status, online, unsent } = sync.state;
    return status === 'approved' && online && !unsent ? text('refreshed') : devices.statusLine();
  },
});

// ---- Average duration of the chosen type of seizure ----

function averageFor(field) {
  const group = form.values[field.averageBy];
  const same = entries.filter((e) =>
    e.type === form.type && e.values[field.id] > 0 && e.id !== form.original?.id &&
    (group == null || e.values[field.averageBy] === group));
  if (!same.length) return null;
  const value = Math.round(same.reduce((sum, e) => sum + e.values[field.id], 0) / same.length);
  const option = allFields(form.type).find((f) => f.id === field.averageBy).options.find((o) => o.value === group);
  return { value, label: text('average') + (option ? ` (${pick(option.name)})` : '') };
}

// ---- Screens ----

const summary = (entry) => describe(entry).map((part) => part.text).join(', ') || '–';

const languageSwitch = () => `
  <div class="seg">${['DE', 'EN'].map((name, i) => `<button data-language="${i}" aria-pressed="${getLanguage() === i}" aria-label="${['Deutsch', 'English'][i]}">${name}</button>`).join('')}</div>`;

const installCard = () => `
  <section class="card">
    <h2>${text('installTitle')}</h2>
    <p>${text('installWhy')}</p>
    <ol>${text('installSteps').map((step) => `<li>${step}</li>`).join('')}</ol>
  </section>`;

// Made-up entries belong in the demo only. Before 0.3.0 they could be loaded everywhere, so they can still be removed.
const examplesButton = () => entries.some(isExample)
  ? `<button class="plain" data-action="removeExamples">${text('removeExamples')}</button>`
  : SERVER ? '' : `<button class="plain" data-action="addExamples">${text('addExamples')}</button>`;

// ---- The list, with its filter ----

const NO_FILTER = { open: false, words: '', type: '', days: 0 };
const PAGE = 200; // a long list would make the phone slow
let filter = { ...NO_FILTER };
let most = PAGE;
function resetFilter(open = false) {
  filter = { ...NO_FILTER, open };
  most = PAGE;
}

function filtered() {
  const words = filter.words.toLowerCase().split(/\s+/).filter(Boolean);
  const now = new Date();
  const from = filter.days ? new Date(now.getFullYear(), now.getMonth(), now.getDate() - filter.days + 1).getTime() : -Infinity;
  return entries.filter((entry) => {
    if (filter.type && entry.type !== filter.type) return false;
    if (entry.at < from) return false;
    if (!words.length) return true;
    const notes = describe(entry).filter((part) => part.kind === 'note').map((part) => part.text.toLowerCase()).join('\n');
    return words.every((word) => notes.includes(word));
  });
}

function filterHtml() {
  const button = (key, value, name) => `<button data-filter="${key}" data-value="${value}" aria-pressed="${String(filter[key]) === String(value)}">${name}</button>`;
  return `
  <div class="filter">
    <input id="search" type="search" enterkeyhint="search" autocomplete="off" placeholder="${text('searchNotes')}" aria-label="${text('searchNotes')}" value="${escape(filter.words)}">
    <div class="seg" role="group" aria-label="${text('include')}">${button('type', '', text('all'))}${Object.entries(TYPES).map(([type, t]) => button('type', type, pick(t.name))).join('')}</div>
    <div class="seg" role="group" aria-label="${text('period')}">${button('days', 0, text('all'))}${button('days', 1, text('today'))}${[7, 30].map((n) => button('days', n, fill('days', n))).join('')}${button('days', 365, fill('monthsBack', 12))}</div>
  </div>`;
}

function listHtml() {
  const list = filtered();
  let year = new Date().getFullYear();
  // A heading wherever an earlier year begins.
  const yearHeading = (time) => {
    const last = year;
    year = new Date(time).getFullYear();
    return year === last ? '' : `<li class="year"><h3>${year}</h3></li>`;
  };
  const rows = list.slice(0, most).map((entry) => `${yearHeading(entry.at)}
    <li class="${entry.type}"><button data-edit="${entry.id}">${icon(TYPES[entry.type].icon)}<span>
      <b>${pick(TYPES[entry.type].name)}, ${formatDay(entry.at)}, ${timeOf(entry)}${entry.example ? ` <i class="tag">${text('example')}</i>` : ''}</b>
      <span>${escape(summary(entry))}</span></span></button></li>`).join('');
  return `
    ${filter.open ? `<p class="small" role="status">${fill('found', list.length, entries.length)}</p>` : ''}
    ${rows ? `<ul class="log">${rows}</ul>` : `<p>${text('noneFound')}</p>`}
    ${list.length > most ? `<button class="plain" data-action="showMore">${text('showMore')}</button>` : ''}`;
}

function homeHtml() {
  const unconnected = SERVER && sync.state.status === 'none';
  const install = !entries.length && !installed ? installCard() : '';
  // Safari on an iPhone, not installed yet. The installed app starts from zero, so connecting comes after that.
  const installFirst = navigator.standalone === false;
  const gone = recentlyDeleted().length;
  return `
  <div class="top">
    <div class="bar"><h1>Eddy</h1>${unconnected ? '<i></i>' : SERVER ? devices.homeStatus() : `<p class="state">${text('local')}</p>`}
      <button class="plain withicon" data-action="config" aria-label="${text('config')}" title="${text('config')}">${icon('config')}<span>${text('config')}</span></button></div>
  </div>
  <main>
    ${waitingWorker ? `<div class="notice"><span>${text('update')}</span><button data-action="update">${text('load')}</button></div>` : ''}
    ${SERVER ? devices.banner() : ''}
    ${installFirst ? install : ''}${unconnected ? devices.connectCard() : ''}
    ${gone ? `<button class="plain withicon" data-action="deleted">${icon('bin')}${text('recentlyDeleted')} (${gone})</button>` : ''}
    <div class="row"><h2>${text('recent')}</h2>${entries.length ? `<button class="round" data-action="filter" aria-pressed="${filter.open}" aria-label="${text('filter')}" title="${text('filter')}">${icon('search')}</button>` : ''}</div>
    ${entries.length ? `${filter.open ? filterHtml() : ''}<div id="list">${listHtml()}</div>` : `<p>${text('empty')}</p>${examplesButton()}${installFirst ? '' : install}`}
  </main>
  <div class="foot">${Object.entries(TYPES).map(([type, t]) => `<button class="new ${type}" data-new="${type}">${icon(t.icon)}${pick(t.name)}</button>`).join('')}</div>`;
}

function deletedHtml() {
  const list = recentlyDeleted();
  return `
  <div class="top"><h1>${text('recentlyDeleted')}</h1><p class="small">${text('deletedHint')}</p></div>
  <main>
    ${list.length ? `<ul class="log still">${list.map((entry) => `
      <li class="${entry.type}">${icon(TYPES[entry.type].icon)}<span><b>${pick(TYPES[entry.type].name)}, ${formatDay(entry.at)}, ${timeOf(entry)}</b>
        <span>${escape(summary(entry))}</span><small>${fill('deletedAt', formatTime(entry.deletedAt))}</small></span>
        <button class="plain" data-back="${entry.id}">${text('bringBack')}</button></li>`).join('')}</ul>` : `<p>${text('deletedNone')}</p>`}
    ${list.length > 1 ? `<button class="plain" data-action="bringAllBack">${text('bringAllBack')}</button>` : ''}
  </main>
  <div class="foot"><button class="back" data-action="home">${text('back')}</button></div>`;
}

// ---- The period, the same for the statistics and the report ----

const PERIOD = 'eddy-period';
let period = { months: 6, from: '', to: '' }; // see periodOf()
try {
  const saved = JSON.parse(localStorage.getItem(PERIOD));
  if (saved && (saved.months || saved.from)) period = { ...period, ...saved };
} catch {
  // Unreadable: keep the one above.
}
const keepPeriod = () => localStorage.setItem(PERIOD, JSON.stringify(period));

function periodHtml() {
  const today = isoDay(Date.now());
  const button = (n, name) => `<button data-months="${n}" aria-pressed="${period.months === n}">${name}</button>`;
  const day = (id, name, value) => `<label>${name}<input type="date" id="period-${id}" data-period="${id}" value="${value}" max="${today}" required></label>`;
  return `
    <div class="seg even" role="group" aria-label="${text('period')}">${[3, 6, 12].map((n) => button(n, fill('monthsBack', n))).join('')}${button(0, text('ownPeriod'))}</div>
    ${period.months ? `<p class="small">${fill('monthsHint', period.months)}</p>` : `<div class="dates">${day('from', text('from'), period.from)}${day('to', text('until'), period.to || today)}</div>`}`;
}

function setMonths(months) {
  // The own period begins as the one that was showing.
  period = months ? { ...period, months } : { months, from: isoDay(periodOf(period, Date.now()).from), to: period.months ? '' : period.to };
  keepPeriod();
  document.activeElement.blur(); // a date on an iPhone stays active when a button is tapped
  redraw();
}

// While a date is being typed it can be empty, or in the year 2.
function setDay(input) {
  if (!input.value || input.value < '1900') return;
  period[input.dataset.period] = input.dataset.period === 'to' && input.value >= isoDay(Date.now()) ? '' : input.value;
  keepPeriod();
  if (view === 'stats') updateStats();
}

function chartsHtml() {
  const now = Date.now();
  const invented = !SERVER && !entries.length;
  return `${invented ? `<p class="small">${text('sourceDemo')}: ${text('sourceNone')}</p>` : ''}${statisticsHtml(invented ? demoEntries(now) : entries, periodOf(period, now), now)}`;
}

// Only the charts, so that a date that is being chosen stays open.
function updateStats() {
  app.querySelector('#charts').innerHTML = chartsHtml();
  showNewest(app);
  drawn.html = statsHtml();
}

function statsHtml() {
  return `
  <div class="top"><h1>${text('statistics')}</h1></div>
  <main>
    ${periodHtml()}
    <div id="charts">${chartsHtml()}</div>
  </main>
  <div class="foot"><button class="back" data-action="config">${text('back')}</button></div>`;
}

// Everything that is not logging: evaluating, the language, the data, the devices and the server.
const configHtml = () => `
  <div class="top"><h1>${text('config')}</h1>${SERVER ? `<p class="small" id="sync">${devices.statusLine()}</p>` : ''}</div>
  <main>
    <div class="tools"><button class="plain withicon" data-action="stats">${icon('chart')}${text('statisticsShort')}</button><button class="plain withicon" data-action="report">${icon('report')}${text('report')}</button></div>
    <section class="card row"><h2>${text('language')}</h2>${languageSwitch()}</section>
    ${SERVER ? devices.html() : ''}
    <section class="card"><h2>${text('dataTitle')}</h2><p id="stored">${SERVER ? devices.storedLine() : text('dataText')}</p><p>${text('sheetText')}</p>
      <button class="plain" data-action="sheet">${text('sheetOpen')}</button>
      ${examplesButton()}
      ${entries.length && !shared() ? `<button class="plain" data-action="clearAll">${text('clearAll')}</button>` : ''}
    </section>
    ${installed ? '' : installCard()}
  </main>
  <div class="foot"><button class="back" data-action="home">${text('back')}</button></div>`;

// ---- Report ----

const REPORT = 'eddy-report';
const report = {
  layout: 'list', seizure: true, toilet: false, note: true, notes: true,
  table: true, charts: true, trend: true, link: true,
};
try {
  const saved = JSON.parse(localStorage.getItem(REPORT));
  Object.assign(report, saved);
  if (saved && !('note' in saved)) report.note = report.notes; // whoever left out notes before does not want these either
} catch {
  // Unreadable settings: keep the ones above.
}
let reportSource = null; // 'own' or 'demo'
const ownEntries = () => entries.filter((entry) => !isExample(entry));
const reportHasContent = () => (reportSource === 'demo' || ownEntries().length > 0) && ['seizure', 'toilet', 'note', 'table', 'charts', 'trend', 'link'].some((key) => report[key]);

function reportHtml() {
  const check = (key, name) => `
    <button class="opt" role="checkbox" data-toggle="${key}" aria-checked="${report[key]}"><span>${name}</span><span class="box"></span></button>`;
  const layout = (key, name) => `<button class="pick" data-layout="${key}" aria-pressed="${report.layout === key}">${icon(key)}<span>${name}</span></button>`;
  const source = (key, name, off) => `<button data-source="${key}" aria-pressed="${reportSource === key}" ${off ? 'disabled' : ''}>${name}</button>`;
  const noOwn = !ownEntries().length;
  return `
  <div class="top"><h1>${text('report')}</h1><p class="small">${text('blankHint')}</p></div>
  <main>
    <h2>${text('period')}</h2>
    ${periodHtml()}
    <div class="grid c2">${layout('list', text('layoutList'))}${layout('calendar', text('layoutCalendar'))}</div>
    <h2>${text('include')}</h2>
    ${Object.entries(TYPES).map(([type, t]) => check(type, type === 'note' ? text('separateNotes') : pick(t.name))).join('')}
    ${check('notes', `${text('entryNotes')}<small>${text('notesHint')}</small>`)}
    <h2>${text('statistics')}</h2>
    ${['table', 'charts', 'trend', 'link'].map((key) => check(key, text('parts')[key])).join('')}
    ${SERVER ? '' : `<h2>${text('source')}</h2>
    <div class="seg">${source('demo', text('sourceDemo'))}${source('own', text('sourceOwn'), noOwn)}</div>`}
    ${noOwn ? `<p class="small">${text('sourceNone')}</p>` : ''}
    ${saveOpensShare && canShare() ? `<p class="small">${text('shareOnly')}</p>` : ''}
  </main>
  <div class="foot"><button class="back" data-action="config">${text('back')}</button>${fileButtons('createReport', 'next', !reportHasContent())}</div>`;
}

// Draws the report screen again without losing the place.
function reportChanged() {
  localStorage.setItem(REPORT, JSON.stringify(report));
  const top = app.querySelector('main').scrollTop;
  const same = selectorOf(document.activeElement);
  render();
  app.querySelector('main').scrollTop = top;
  if (same) app.querySelector(same)?.focus({ preventScroll: true });
}

// ---- Handing out files ----

// Not every browser can share files. A PDF stands for all of them here, because a CSV file is allowed wherever that is.
const canShare = () => !!navigator.canShare?.({ files: [new File(['x'], 'x.pdf', { type: 'application/pdf' })] });
// An app on the iPhone's Home Screen has no downloads. Its share menu has "Save to Files".
const saveOpensShare = navigator.standalone === true;
const fileButtons = (action, style, disabled) => ['save', ...(canShare() ? ['share'] : [])]
  .map((how) => `<button class="${style}" data-action="${action}" data-how="${how}" ${disabled ? 'disabled' : ''}>${text(how)}</button>`).join('');

async function handOut(file, how) {
  if (how === 'share' || (saveOpensShare && canShare())) {
    try {
      return await navigator.share({ files: [file] });
    } catch (error) {
      if (error.name === 'AbortError') return; // closed without choosing
      console.error(error);
    }
  }
  const link = document.createElement('a');
  link.href = URL.createObjectURL(file);
  link.download = file.name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 60000);
  toast(fill('fileSaved', file.name));
}

const dated = (name, now) => `${name}-${isoDay(now)}`;

async function createReport(button) {
  const now = Date.now();
  const demo = reportSource === 'demo';
  let file;
  try {
    const bytes = buildReport(demo ? demoEntries(now) : ownEntries(), { ...report, period }, { now, demo });
    file = new File([bytes], `${dated(text('fileName'), now)}.pdf`, { type: 'application/pdf' });
  } catch (error) {
    console.error(error);
    return toast(text('reportFailed'));
  }
  await handOut(file, button.dataset.how);
}

// ---- Spreadsheet ----

let sheet = null; // { read, options } while a preview is showing, or { error }

const sheetHtml = () => (sheet?.read
  ? exchange.previewHtml(sheet.read, [...entries, ...deleted], sheet.options)
  : exchange.startHtml(entries, sheet?.error, fileButtons('exportSheet', 'plain')));

function openSheet(next = null) {
  sheet = next;
  view = 'sheet';
  render();
}

function chooseSheet() {
  document.querySelector('#sheet-input')?.remove();
  const input = document.createElement('input');
  Object.assign(input, { type: 'file', id: 'sheet-input', accept: '.csv,.tsv,.txt,text/csv,text/plain', hidden: true });
  input.onchange = async () => {
    const [file] = input.files;
    input.remove();
    if (!file) return;
    let read;
    try {
      read = readSheet(new Uint8Array(await file.arrayBuffer()), Date.now());
    } catch (error) {
      console.error(error);
      read = { error: 'read' };
    }
    if (view === 'sheet') openSheet(read.error ? read : { read, options: { noTime: false, similar: false, deleted: false } });
  };
  document.body.append(input); // Safari forgets inputs that are not in the page
  input.click();
}

async function importSheet() {
  const now = Date.now();
  let list;
  const done = await write(async () => {
    await load(); // something may have arrived while the preview was showing
    list = exchange.plan(sheet.read, [...entries, ...deleted], sheet.options).chosen.map(({ entry }) => ({ ...entry, createdAt: now, import: now }));
    await store.putEntries(list);
  });
  if (!done) return;
  resetFilter();
  goHome();
  toast(fill('imported', list.length), undoWith(() => store.removeEntries(list)));
}

const exportSheet = (button) => handOut(new File([writeSheet(entries, getLanguage() === 0)], `${dated(text('sheetFile'), Date.now())}.csv`, { type: 'text/csv' }), button.dataset.how);

function formHtml() {
  const type = TYPES[form.type];
  const step = type.steps[form.step];
  return `
  <div class="top">
    <div class="prog" role="img" aria-label="${text('step')} ${form.step + 1}/${type.steps.length}">${type.steps.map((_, i) => `<i class="${i <= form.step ? 'on' : ''}"></i>`).join('')}</div>
    <div class="row"><div class="kind">${icon(type.icon)}${pick(type.name)}</div>${form.original ? `<button class="delete" data-action="remove">${icon('bin')}${text('remove')}</button>` : ''}</div>
    <h1>${pick(step.title)}</h1>
  </div>
  <main>${step.fields.map((field) => widgets.html(field, form, field.kind === 'duration' ? averageFor(field) : null)).join('')}</main>
  <div class="foot"><button class="back" data-action="back">${text(form.step ? 'back' : 'cancel')}</button><button class="next" data-action="next"></button></div>`;
}

const SCREENS = { home: homeHtml, deleted: deletedHtml, config: configHtml, stats: statsHtml, sheet: sheetHtml, report: reportHtml };
let drawn = {}; // the screen that is showing, and its HTML

function render() {
  redrawAfter = false;
  if (drawn.view !== view) pull.reset();
  drawn = { view };
  document.documentElement.lang = ['de', 'en'][getLanguage()];
  if (view !== 'form') {
    app.className = ['report', 'stats', 'sheet'].includes(view) ? 'report' : '';
    drawn.html = SCREENS[view]();
    app.innerHTML = drawn.html;
    showWaiting();
    if (view === 'stats') showNewest(app);
    return;
  }
  const fields = TYPES[form.type].steps[form.step].fields;
  const duration = fields.find((field) => field.kind === 'duration');
  // Until someone moves the wheels, the duration follows the average of the chosen type.
  if (duration && !form.durationTouched) form.values[duration.id] = averageFor(duration)?.value ?? 60;
  app.className = `${form.type} step`;
  app.innerHTML = formHtml();
  if (fields.some((field) => field.kind === 'time')) widgets.startClock(form, changed);
  if (duration) widgets.startWheels(form, duration.id, changed);
  changed();
}

// After every change to the form: keep the draft, and say what the main button does.
function changed() {
  store.saveDraft(form);
  const { steps } = TYPES[form.type];
  const filled = steps[form.step].fields.some((f) => f.kind === 'time' || f.kind === 'duration' || form.values[f.id]);
  const last = form.step === steps.length - 1;
  const button = app.querySelector('.next');
  button.textContent = text(last ? 'save' : filled ? 'next' : 'skip');
  button.disabled = steps[form.step].fields.some((f) => f.required && !String(form.values[f.id] ?? '').trim());
}

let toastTimer;
function toast(message, undo) {
  document.querySelector('#toast')?.remove();
  const box = document.createElement('div');
  box.id = 'toast';
  box.setAttribute('role', 'status');
  box.innerHTML = `<span>${message}</span>${undo ? `<button>${text('undo')}</button>` : ''}`;
  if (undo) box.querySelector('button').onclick = () => { box.remove(); undo(); };
  app.append(box);
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { box.remove(); showFresh(); }, 6000);
}

// ---- Actions ----

function openForm(next) {
  form = next;
  view = 'form';
  render();
}

function goHome() {
  form = null;
  sheet = null;
  view = 'home';
  store.clearDraft();
  render();
}

// Writes to the device, then shows the new list. Returns false if the device refused.
async function write(work) {
  if (busy) return false;
  busy = true;
  try {
    await work();
    if (SERVER) sync.sync();
    await load();
    return true;
  } catch (error) {
    console.error(error);
    toast(text('failed'));
    return false;
  } finally {
    busy = false;
  }
}

// A deleted entry is stored again without the mark that it is deleted.
async function bringBack(list) {
  if (!list.length || !(await write(() => store.putEntries(list.map(({ deletedAt, ...entry }) => entry))))) return;
  if (recentlyDeleted().length) render();
  else goHome();
  toast(text('broughtBack'));
}

const undoWith = (work) => async () => { if (await write(work)) render(); };

async function save() {
  const { type, at, values, original } = form;
  const entry = { id: store.newId(), createdAt: Date.now(), ...original, type, at, values: { ...values } };
  if (original && original.at !== at) delete entry.values.timeUnknown; // from an import, and now it is known
  if (!(await write(() => store.putEntries([entry])))) return;
  if (!original) resetFilter(); // or the new entry might be hidden
  goHome();
  toast(text('saved'), undoWith(() => (original ? store.putEntries([original]) : store.removeEntries([entry]))));
}

// Removes entries with a way back.
async function remove(list, message) {
  if (!(await write(() => store.removeEntries(list)))) return;
  goHome();
  toast(message, undoWith(() => store.putEntries(list)));
}

// toDevices: scrolls to the part about the devices and the server, also once the server has filled it.
function openConfig(toDevices = false) {
  view = 'config';
  let scroll = toDevices;
  const reach = () => { if (scroll) app.querySelector('#devices').scrollIntoView(); };
  if (SERVER) {
    devices.open({ redraw: () => { if (view === 'config') { redraw(); reach(); scroll = false; } }, toast });
  }
  render();
  reach();
}

const actions = {
  config: () => openConfig(),
  devices: () => openConfig(true), // from the notices on the home screen
  report() { view = 'report'; reportSource = SERVER || ownEntries().length ? 'own' : 'demo'; render(); },
  stats() { view = 'stats'; render(); },
  deleted() { view = 'deleted'; render(); },
  bringAllBack: () => bringBack(recentlyDeleted()),
  filter() { resetFilter(!filter.open); render(); },
  showMore() { most += PAGE; updateList(); },
  sheet: () => openSheet(),
  chooseSheet,
  importSheet,
  exportSheet,
  createReport,
  home: goHome,
  save,
  remove: () => remove([form.original], text('removed')),
  clearAll: () => remove(entries, text('allRemoved')),
  removeExamples: () => remove(entries.filter(isExample), text('removed')),
  async addExamples() {
    const now = Date.now();
    const list = EXAMPLES.map(([type, hoursAgo, values, ...note]) => ({
      id: store.newId(), type, at: now - hoursAgo * 36e5, createdAt: now, example: true,
      values: note.length ? { ...values, note: pick(note) } : values,
    }));
    if (await write(() => store.putEntries(list))) goHome();
  },
  update(button) { wait(button, () => { waitingWorker.postMessage('update'); return pause(10000); }); }, // the page loads again before that
  next() {
    if (form.step === 0) form.at ??= Date.now(); // the clock stops here, not when saving
    if (form.step === TYPES[form.type].steps.length - 1) return save();
    form.step++;
    render();
  },
  back() {
    if (form.step) {
      form.step--;
      render();
      return;
    }
    const discarded = form;
    const worthKeeping = form.at != null || Object.keys(form.values).length;
    goHome();
    if (worthKeeping && !discarded.original) toast(text('discarded'), () => openForm(discarded));
  },
};

app.addEventListener('click', (event) => {
  const button = event.target.closest('button');
  if (!button || isWaiting(button)) return;
  const data = button.dataset;
  if (data.server) return wait(button, () => devices.act(data.server, data.id));
  if (data.action) actions[data.action](button);
  else if (data.language) { setLanguage(+data.language); redraw(); }
  else if (data.layout) { report.layout = data.layout; reportChanged(); }
  else if (data.toggle) { report[data.toggle] = !report[data.toggle]; reportChanged(); }
  else if (data.filter) {
    filter[data.filter] = data.filter === 'days' ? +data.value : data.value;
    most = PAGE;
    button.parentNode.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', b === button));
    updateList();
  } else if (data.months) setMonths(+data.months);
  else if (data.back) bringBack(deleted.filter((entry) => entry.id === data.back));
  else if (data.sheet) { sheet.options[data.sheet] = !sheet.options[data.sheet]; redraw(); }
  else if (data.unimport) remove(entries.filter((entry) => String(entry.import) === data.unimport), text('removed'));
  else if (data.source) { reportSource = data.source; reportChanged(); }
  else if (data.new) openForm({ type: data.new, step: 0, at: null, values: {}, original: null, durationTouched: false });
  else if (data.edit) {
    const original = entries.find((e) => e.id === data.edit);
    openForm({ type: original.type, step: 0, at: original.at, values: { ...original.values }, original, durationTouched: true });
  } else if (data.field) {
    const field = allFields(form.type).find((f) => f.id === data.field);
    const { value } = field.options.find((o) => String(o.value) === data.value);
    form.values[field.id] = field.level && form.values[field.id] === value ? null : value;
    button.parentNode.querySelectorAll('.pick').forEach((b) => b.setAttribute('aria-pressed', String(form.values[field.id]) === b.dataset.value));
    changed();
  } else if (data.check) {
    form.values[data.check] = !form.values[data.check];
    button.setAttribute('aria-checked', form.values[data.check]);
    changed();
  } else if (data.earlier) { widgets.moveTime(form, -data.earlier); changed(); }
  else if ('picture' in data) widgets.choosePicture(form, changed);
  else if ('now' in data) { widgets.setTime(form, null); changed(); }
  else if ('average' in data) { form.durationTouched = false; render(); }
});

app.addEventListener('submit', (event) => {
  event.preventDefault();
  if (!isWaiting(event.submitter)) wait(event.submitter, () => devices.submit(event.target));
});

app.addEventListener('input', (event) => {
  if (event.target.dataset.period) return setDay(event.target);
  if (view === 'config') return devices.typed(event.target);
  if (event.target.id === 'search') {
    filter.words = event.target.value;
    most = PAGE;
    return updateList();
  }
  const id = event.target.dataset.note;
  if (!id) return;
  form.values[id] = event.target.value;
  changed();
});

setInterval(() => { if (view === 'form' && form.at == null) widgets.paintClock(form); }, 1000);

// Only the list, so that the search field keeps its keyboard and a word that is being dictated.
function updateList() {
  app.querySelector('#list').innerHTML = listHtml();
  drawn.html = null;
}

// The screens that show entries, and so change when entries arrive.
const LIVE = ['home', 'deleted', 'stats'];

// Draws the screen again without losing the place, for changes that nobody tapped for.
function redraw() {
  if (LIVE.includes(view) && drawn.view === view && drawn.html === SCREENS[view]()) return;
  if (document.activeElement.id === 'search') {
    if (entries.length) updateList();
    return;
  }
  if (document.activeElement.dataset.period) {
    if (view === 'stats') updateStats();
    return;
  }
  if (held) {
    redrawAfter = true;
    return;
  }
  const toastBox = document.querySelector('#toast');
  const top = app.querySelector('main')?.scrollTop;
  const { id } = document.activeElement;
  render();
  app.querySelector('main').scrollTop = top;
  if (id) document.getElementById(id)?.focus({ preventScroll: true });
  if (toastBox) app.append(toastBox);
}

async function showFresh() {
  try {
    await load();
  } catch {
    return;
  }
  if (LIVE.includes(view)) redraw();
}
// What was deleted leaves its list after a while, also when nothing else happens.
setInterval(() => { if (!document.hidden && LIVE.includes(view)) redraw(); }, 30000);
app.addEventListener('focusout', ({ target }) => {
  const kept = target.dataset.period && (period[target.dataset.period] || isoDay(Date.now()));
  if (kept && target.value !== kept) target.value = kept; // left empty, or in the future
});
app.addEventListener('focusout', (event) => { if (event.target.id === 'search') setTimeout(() => { if (view === 'home') redraw(); }, 300); });
startCharts(app);

function serverChanged(newEntries) {
  if (newEntries) return showFresh();
  if (view === 'home') redraw();
  if (view === 'config') {
    app.querySelector('#sync').textContent = devices.statusLine();
    app.querySelector('#stored').textContent = devices.storedLine();
    devices.stateChanged();
  }
}

// Coming back to the app: "today" may have changed, or another tab may have added entries.
document.addEventListener('visibilitychange', async () => {
  if (document.hidden || !LIVE.includes(view)) return;
  showFresh();
});

// Keep the buttons above the iPhone keyboard.
const viewport = window.visualViewport;
if (viewport) {
  const fit = () => {
    if (viewport.scale > 1.01) return; // zoomed in by hand
    document.documentElement.style.setProperty('--height', `${viewport.height}px`);
    scrollTo(0, 0);
  };
  viewport.addEventListener('resize', fit);
  fit();
}

// ---- Offline copy and updates ----

async function startWorker() {
  if (!('serviceWorker' in navigator)) return;
  const hadWorker = !!navigator.serviceWorker.controller;
  registration = await navigator.serviceWorker.register('./sw.js', { scope: './', updateViaCache: 'none' });
  const offer = (worker) => {
    if (!worker || !hadWorker) return;
    waitingWorker = worker;
    if (view === 'home') redraw();
  };
  offer(registration.waiting);
  registration.addEventListener('updatefound', () => {
    const worker = registration.installing;
    worker.addEventListener('statechange', () => { if (worker.state === 'installed') offer(worker); });
  });
  // A half-finished entry survives the reload as a draft.
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (hadWorker) location.reload(); });
  // An installed app can stay open for days, so look for a new version whenever it comes back.
  document.addEventListener('visibilitychange', () => { if (!document.hidden) registration.update().catch(() => {}); });
}

// ---- Start ----

try {
  await load();
} catch (error) {
  console.error(error);
}
const draft = store.loadDraft();
const started = draft && (draft.original || draft.at != null || Object.keys(draft.values).length);
if (started && TYPES[draft.type]?.steps[draft.step]) openForm(draft);
else render();
navigator.storage?.persist?.().catch(() => {});
startWorker().catch(console.error);
if (SERVER) sync.start(serverChanged).catch(console.error);
