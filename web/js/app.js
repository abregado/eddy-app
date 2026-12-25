import { TYPES, EXAMPLES } from './events.js';
import { icon } from './icons.js';
import { text, pick, escape, getLanguage, setLanguage, formatDuration, formatTime, formatDay } from './text.js';
import * as store from './store.js';
import * as widgets from './widgets.js';

const app = document.querySelector('#app');
const installed = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;

let entries = [];
let view = 'home'; // 'home', 'about' or 'form'
let form = null; // { type, step, at, values, original, durationTouched }
let waitingWorker = null;
let busy = false;

const isExample = (entry) => entry.example;
const allFields = (type) => TYPES[type].steps.flatMap((step) => step.fields.map((field) => ({ ...field, short: step.short })));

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

function summary(entry) {
  const parts = [];
  for (const field of allFields(entry.type)) {
    const value = entry.values[field.id];
    if (value == null || value === '' || value === false) continue;
    if (field.kind === 'one') {
      const name = pick(field.options.find((o) => o.value === value).name);
      parts.push(field.level ? `${pick(field.short)} ${field.numbered ? `${value} (${name})` : name}` : name);
    }
    if (field.kind === 'check') parts.push(pick(field.name));
    if (field.kind === 'duration') parts.push(`${formatDuration(value)} ${text('min')}`);
    if (field.kind === 'note') parts.push(value);
  }
  return parts.join(', ') || '–';
}

const languageSwitch = () => `
  <div class="seg">${['DE', 'EN'].map((name, i) => `<button data-language="${i}" aria-pressed="${getLanguage() === i}" aria-label="${['Deutsch', 'English'][i]}">${name}</button>`).join('')}</div>`;

const installCard = () => `
  <section class="card">
    <h2>${text('installTitle')}</h2>
    <p>${text('installWhy')}</p>
    <ol>${text('installSteps').map((step) => `<li>${step}</li>`).join('')}</ol>
  </section>`;

const examplesButton = () => entries.some(isExample)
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
    <p class="small">${text('local')}</p>
  </div>
  <main>
    ${waitingWorker ? `<div class="notice"><span>${text('update')}</span><button data-action="update">${text('load')}</button></div>` : ''}
    <h2>${text('recent')}</h2>
    ${rows ? `<ul class="log">${rows}</ul>` : `<p>${text('empty')}</p>${examplesButton()}${installed ? '' : installCard()}`}
  </main>
  <div class="foot">${Object.entries(TYPES).map(([type, t]) => `<button class="new ${type}" data-new="${type}">${icon(t.icon)}${pick(t.name)}</button>`).join('')}</div>`;
}

const aboutHtml = () => `
  <div class="top"><div class="row"><h1>${text('about')}</h1>${languageSwitch()}</div></div>
  <main>
    ${installed ? '' : installCard()}
    <section class="card"><h2>${text('dataTitle')}</h2><p>${text('dataText')}</p>
      ${examplesButton()}
      ${entries.length ? `<button class="plain" data-action="clearAll">${text('clearAll')}</button>` : ''}
    </section>
  </main>
  <div class="foot"><button class="back" data-action="home">${text('back')}</button></div>`;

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

function render() {
  document.documentElement.lang = ['de', 'en'][getLanguage()];
  if (view !== 'form') {
    app.className = '';
    app.innerHTML = view === 'home' ? homeHtml() : aboutHtml();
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
  toastTimer = setTimeout(() => box.remove(), 6000);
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
    entries = await store.loadEntries();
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
  update() { waitingWorker.postMessage('update'); },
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
  if (!button) return;
  const data = button.dataset;
  if (data.action) actions[data.action]();
  else if (data.language) { setLanguage(+data.language); render(); }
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
  else if ('now' in data) { widgets.setTime(form, null); changed(); }
  else if ('average' in data) { form.durationTouched = false; render(); }
});

app.addEventListener('input', (event) => {
  const id = event.target.dataset.note;
  if (!id) return;
  form.values[id] = event.target.value;
  changed();
});

setInterval(() => { if (view === 'form' && form.at == null) widgets.paintClock(form); }, 1000);

// Coming back to the app: "today" may have changed, or another tab may have added entries.
document.addEventListener('visibilitychange', async () => {
  if (document.hidden || view !== 'home') return;
  const fresh = await store.loadEntries().catch(() => null);
  if (fresh && view === 'home' && !document.querySelector('#toast')) { entries = fresh; render(); }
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
  const registration = await navigator.serviceWorker.register('./sw.js', { scope: './', updateViaCache: 'none' });
  const offer = (worker) => {
    if (!worker || !hadWorker) return;
    waitingWorker = worker;
    if (view === 'home' && !document.querySelector('#toast')) render();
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
  entries = await store.loadEntries();
} catch (error) {
  console.error(error);
}
const draft = store.loadDraft();
const started = draft && (draft.original || draft.at != null || Object.keys(draft.values).length);
if (started && TYPES[draft.type]?.steps[draft.step]) openForm(draft);
else render();
navigator.storage?.persist?.().catch(() => {});
startWorker().catch(console.error);
