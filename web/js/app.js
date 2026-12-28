import { TYPES, EXAMPLES } from './events.js';
import { icon } from './icons.js';
import { text, pick, escape, getLanguage, setLanguage, formatDuration, formatTime, formatDay } from './text.js';
import { allFields, describe } from './describe.js';
import { demoEntries } from './demo.js';
import { buildReport } from './report.js';
import { SERVER } from './config.js';
import * as devices from './devices.js';
import { startPull } from './pull.js';
import * as sync from './sync.js';
import * as store from './store.js';
import * as widgets from './widgets.js';

const app = document.querySelector('#app');
const installed = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;

let entries = [];
let view = 'home'; // 'home', 'about', 'report', 'server' or 'form'
let form = null; // { type, step, at, values, original, durationTouched }
let waitingWorker = null;
let registration = null; // of the service worker
let busy = false;

const isExample = (entry) => entry.example;
// Entries of a type that only a newer version of the app knows are kept, but not shown.
const loadKnown = async () => (await store.loadEntries()).filter((entry) => TYPES[entry.type]);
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
  allowed: () => view === 'home' || view === 'server',
  // Without a server there is still a newer version of the app to look for, and entries from another tab.
  async refresh() {
    letGo(); // the finger may still be holding, and new entries should show now
    const looking = Promise.race([registration?.update().catch(() => {}), pause(4000)]);
    if (SERVER) await sync.sync();
    else await looking;
    if (view === 'server') await devices.load();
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

const examplesButton = () => shared() && !entries.some(isExample) ? '' : entries.some(isExample)
  ? `<button class="plain" data-action="removeExamples">${text('removeExamples')}</button>`
  : `<button class="plain" data-action="addExamples">${text('addExamples')}</button>`;

function homeHtml() {
  const rows = entries.map((entry) => `
    <li class="${entry.type}"><button data-edit="${entry.id}">${icon(TYPES[entry.type].icon)}<span>
      <b>${pick(TYPES[entry.type].name)}, ${formatDay(entry.at)} ${formatTime(entry.at)}${entry.example ? ` <i class="tag">${text('example')}</i>` : ''}</b>
      <span>${escape(summary(entry))}</span></span></button></li>`).join('');
  return `
  <div class="top">
    <div class="row"><h1>Eddy</h1><div class="row">${languageSwitch()}<button class="round" data-action="about" aria-label="${text('about')}">${icon('menu')}</button></div></div>
    ${SERVER ? devices.homeButton() : `<p class="small">${text('local')}</p>`}
  </div>
  <main>
    ${waitingWorker ? `<div class="notice"><span>${text('update')}</span><button data-action="update">${text('load')}</button></div>` : ''}
    ${SERVER ? devices.banner() : ''}
    <div class="row"><h2>${text('recent')}</h2><button class="plain withicon" data-action="report">${icon('report')}${text('report')}</button></div>
    ${rows ? `<ul class="log">${rows}</ul>` : `<p>${text('empty')}</p>${examplesButton()}${installed ? '' : installCard()}`}
  </main>
  <div class="foot">${Object.entries(TYPES).map(([type, t]) => `<button class="new ${type}" data-new="${type}">${icon(t.icon)}${pick(t.name)}</button>`).join('')}</div>`;
}

const aboutHtml = () => `
  <div class="top"><div class="row"><h1>${text('about')}</h1>${languageSwitch()}</div></div>
  <main>
    ${installed ? '' : installCard()}
    <section class="card"><h2>${text('dataTitle')}</h2><p>${text(shared() ? 'sharedData' : 'dataText')}</p>
      ${examplesButton()}
      ${entries.length && !shared() ? `<button class="plain" data-action="clearAll">${text('clearAll')}</button>` : ''}
    </section>
  </main>
  <div class="foot"><button class="back" data-action="home">${text('back')}</button></div>`;

// ---- Report ----

const REPORT = 'eddy-report';
const LIMITS = { showMonths: [1, 12], meanMonths: [1, 24] };
const report = {
  layout: 'list', seizure: true, toilet: false, notes: true,
  table: true, charts: true, trend: true, link: true,
  showMonths: 3, meanMonths: 6,
};
try {
  Object.assign(report, JSON.parse(localStorage.getItem(REPORT)));
} catch {
  // Unreadable settings: keep the ones above.
}
let reportSource = null; // 'own' or 'demo'
const ownEntries = () => entries.filter((entry) => !isExample(entry));
const reportHasContent = () => ['seizure', 'toilet', 'table', 'charts', 'trend', 'link'].some((key) => report[key]);

function reportHtml() {
  const check = (key, name) => `
    <button class="opt" role="checkbox" data-toggle="${key}" aria-checked="${report[key]}"><span>${name}</span><span class="box"></span></button>`;
  const layout = (key, name) => `<button class="pick" data-layout="${key}" aria-pressed="${report.layout === key}">${icon(key)}<span>${name}</span></button>`;
  const stepper = (key) => {
    const [least, most] = LIMITS[key];
    const button = (by, sign, name, end) => `<button data-stepper="${key}" data-by="${by}" aria-label="${text(key)}: ${name}" ${report[key] === end ? 'disabled' : ''}>${sign}</button>`;
    return `
    <div class="stepper"><span>${text(key)}<small>${text(`${key}Hint`)}</small></span>
      ${button(-1, '−', text('fewer'), least)}<output>${report[key]}</output>${button(1, '+', text('greater'), most)}</div>`;
  };
  const source = (key, name, off) => `<button data-source="${key}" aria-pressed="${reportSource === key}" ${off ? 'disabled' : ''}>${name}</button>`;
  const noOwn = !ownEntries().length;
  return `
  <div class="top"><h1>${text('report')}</h1><p class="small">${text('blankHint')}</p></div>
  <main>
    <div class="grid c2">${layout('list', text('layoutList'))}${layout('calendar', text('layoutCalendar'))}</div>
    <h2>${text('include')}</h2>
    ${Object.entries(TYPES).map(([type, t]) => check(type, pick(t.name))).join('')}
    ${check('notes', `${text('notes')}<small>${text('notesHint')}</small>`)}
    ${stepper('showMonths')}
    <h2>${text('statistics')}</h2>
    ${['table', 'charts', 'trend', 'link'].map((key) => check(key, text('parts')[key])).join('')}
    ${stepper('meanMonths')}
    <h2>${text('source')}</h2>
    <div class="seg">${source('demo', text('sourceDemo'))}${source('own', text('sourceOwn'), noOwn)}</div>
    ${noOwn ? `<p class="small">${text('sourceNone')}</p>` : ''}
  </main>
  <div class="foot"><button class="back" data-action="home">${text('back')}</button><button class="next" data-action="createReport" ${reportHasContent() ? '' : 'disabled'}>${text('create')}</button></div>`;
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

async function createReport() {
  const now = Date.now();
  const demo = reportSource === 'demo';
  let file;
  try {
    const bytes = buildReport(demo ? demoEntries(now) : ownEntries(), report, { now, demo });
    const d = new Date(now);
    const day = [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((n) => String(n).padStart(2, '0')).join('-');
    file = new File([bytes], `${text('fileName')}-${day}.pdf`, { type: 'application/pdf' });
  } catch (error) {
    console.error(error);
    return toast(text('reportFailed'));
  }
  // On a phone the share sheet has printing, mail and saving. An installed iPhone app has no downloads.
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return;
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
}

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

let drawn = {}; // the screen that is showing, and its HTML

function render() {
  redrawAfter = false;
  if (drawn.view !== view) pull.reset();
  drawn = { view };
  document.documentElement.lang = ['de', 'en'][getLanguage()];
  if (view !== 'form') {
    app.className = view === 'report' ? 'report' : '';
    drawn.html = { home: homeHtml, about: aboutHtml, report: reportHtml, server: devices.html }[view]();
    app.innerHTML = drawn.html;
    showWaiting();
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
  app.querySelector('.next').textContent = text(last ? 'save' : filled ? 'next' : 'skip');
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
    entries = await loadKnown();
    return true;
  } catch (error) {
    console.error(error);
    toast(text('failed'));
    return false;
  } finally {
    busy = false;
  }
}

const undoWith = (work) => async () => { if (await write(work)) render(); };

async function save() {
  const { type, at, values, original } = form;
  const entry = { id: store.newId(), createdAt: Date.now(), ...original, type, at, values };
  if (!(await write(() => store.putEntries([entry])))) return;
  goHome();
  toast(text('saved'), undoWith(() => (original ? store.putEntries([original]) : store.removeEntries([entry]))));
}

// Removes entries with a way back.
async function remove(list, message) {
  if (!(await write(() => store.removeEntries(list)))) return;
  goHome();
  toast(message, undoWith(() => store.putEntries(list)));
}

const actions = {
  about() { view = 'about'; render(); },
  report() { view = 'report'; reportSource = ownEntries().length ? 'own' : 'demo'; render(); },
  server() {
    view = 'server';
    devices.open({ redraw: () => { if (view === 'server') redraw(); }, toast });
    render();
  },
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
  else if (data.language) { setLanguage(+data.language); render(); }
  else if (data.layout) { report.layout = data.layout; reportChanged(); }
  else if (data.toggle) { report[data.toggle] = !report[data.toggle]; reportChanged(); }
  else if (data.source) { reportSource = data.source; reportChanged(); }
  else if (data.stepper) {
    const [least, most] = LIMITS[data.stepper];
    report[data.stepper] = Math.max(least, Math.min(most, report[data.stepper] + +data.by));
    reportChanged();
  } else if (data.new) openForm({ type: data.new, step: 0, at: null, values: {}, original: null, durationTouched: false });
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
  else if ('now' in data) { widgets.setTime(form, null); changed(); }
  else if ('average' in data) { form.durationTouched = false; render(); }
});

app.addEventListener('submit', (event) => {
  event.preventDefault();
  if (!isWaiting(event.submitter)) wait(event.submitter, () => devices.submit(event.target));
});

app.addEventListener('input', (event) => {
  if (view === 'server') return devices.typed(event.target);
  const id = event.target.dataset.note;
  if (!id) return;
  form.values[id] = event.target.value;
  changed();
});

setInterval(() => { if (view === 'form' && form.at == null) widgets.paintClock(form); }, 1000);

// Draws the screen again without losing the place, for changes that nobody tapped for.
function redraw() {
  if (view === 'home' && drawn.view === view && drawn.html === homeHtml()) return;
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
  const fresh = await loadKnown().catch(() => null);
  if (!fresh) return;
  entries = fresh;
  if (view === 'home') redraw();
}

function serverChanged(newEntries) {
  if (newEntries) return showFresh();
  if (view === 'home') redraw();
  if (view === 'server') {
    app.querySelector('#sync').textContent = devices.statusLine();
    devices.stateChanged();
  }
}

// Coming back to the app: "today" may have changed, or another tab may have added entries.
document.addEventListener('visibilitychange', async () => {
  if (document.hidden || view !== 'home') return;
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
  entries = await loadKnown();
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
