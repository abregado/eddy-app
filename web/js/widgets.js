// One widget per field kind. html() draws it. start() brings the clock and the wheels to life.
// form: { at, values, durationTouched }. at is null while the clock follows the current time.
import { icon } from './icons.js';
import { pictureTime } from './picture.js';
import { text, fill, pick, escape, seconds, formatDuration, formatTime, formatDay } from './text.js';

const MINUTE = 6e4;
const toMinute = (time) => Math.floor(time / MINUTE) * MINUTE;
const find = (selector) => document.querySelector(selector);

export function html(field, form, average) {
  if (field.kind === 'time') return clockHtml();
  if (field.kind === 'one') return optionsHtml(field, form.values[field.id]);
  if (field.kind === 'check') return checkHtml(field, form.values[field.id]);
  if (field.kind === 'duration') return wheelsHtml(average, form.values[field.id]);
  return noteHtml(field, form.values[field.id]);
}

function optionsHtml(field, value) {
  const buttons = field.options.map((o) => `
    <button class="pick" data-field="${field.id}" data-value="${o.value}" aria-pressed="${value === o.value}">
      ${icon(o.icon)}<span>${field.numbered ? `<b>${o.value}</b>` : ''}${pick(o.name)}</span>
    </button>`).join('');
  return `<div class="grid c${field.options.length}" role="group">${buttons}</div>` + (field.level ? `<p class="hint">${text('clear')}</p>` : '');
}

const checkHtml = (field, value) => `
  <button class="pick wide" role="checkbox" data-check="${field.id}" aria-checked="${!!value}">
    ${icon(field.icon)}<span>${pick(field.name)}</span><span class="box"></span>
  </button>`;

const noteHtml = (field, value) => `
  ${field.label ? `<label class="l" for="note-${field.id}">${text('notes')}</label>` : ''}
  <p class="hint">${text('dictate')}</p>
  <textarea id="note-${field.id}" data-note="${field.id}" aria-label="${text('notes')}">${escape(value ?? '')}</textarea>`;

function clockHtml() {
  const ticks = Array.from({ length: 60 }, (_, i) => {
    const hour = i % 5 === 0;
    return `<path d="M100 6v${hour ? 9 : 4}" transform="rotate(${i * 6} 100 100)" stroke="var(${hour ? '--ink' : '--dim'})" stroke-width="${hour ? 2.5 : 1}"/>`;
  }).join('');
  const numbers = Array.from({ length: 12 }, (_, i) => {
    const angle = ((i + 1) * Math.PI) / 6;
    return `<text x="${100 + 72 * Math.sin(angle)}" y="${100 - 72 * Math.cos(angle)}" dy=".36em" text-anchor="middle" font-size="17" font-weight="600" fill="var(--ink)">${i + 1}</text>`;
  }).join('');
  const steps = [1, 5, 15, 60].map((m) => `<button data-earlier="${m}">−${m === 60 ? `1 ${text('hour')}` : `${m} ${text('min')}`}</button>`).join('');
  return `
  <div class="time">
    <svg class="dial" id="dial" viewBox="0 0 200 200" role="slider" tabindex="0" aria-label="${text('clock')}" aria-valuemin="0" aria-valuemax="1439">
      <circle cx="100" cy="100" r="98" fill="var(--soft)"/>${ticks}${numbers}
      <path id="hour-hand" d="M100 100V58" stroke="var(--ink)" stroke-width="8" stroke-linecap="round"/>
      <g id="minute-hand"><path d="M100 100V26" stroke="var(--act)" stroke-width="5" stroke-linecap="round"/><circle cx="100" cy="30" r="11" fill="var(--act)"/></g>
      <circle cx="100" cy="100" r="7" fill="var(--ink)"/>
    </svg>
    <div class="reading"><div class="digits"><span id="clock-time"></span><small id="clock-day"></small><input id="picker" type="datetime-local" aria-label="${text('clock')}"></div>
      <button class="from-picture" data-picture aria-label="${text('fromPicture')}" title="${text('fromPicture')}">${icon('picture')}</button></div>
    <div class="quick">${steps}<button data-now>${text('now')}</button></div>
    <p class="small" id="clock-hint" role="status">${text('turn')}</p>
  </div>`;
}

function wheelsHtml(average, value) {
  // An imported seizure can be longer than an hour. Then the wheel for the minutes goes on.
  const wheel = (id, name, format, left, rows = 60) => `
    <div class="wheel" id="${id}" tabindex="0" role="spinbutton" aria-valuemin="0" aria-valuemax="${rows - 1}" aria-label="${name}">${Array.from({ length: rows }, (_, n) => `<div>${format(n)}</div>`).join('')}</div>
    <span class="unit" style="left:${left}%">${name}</span>`;
  return `
  <div class="wheels">${wheel('wheel-min', text('min'), String, 28, Math.max(60, Math.floor((value ?? 0) / 60) + 1))}${wheel('wheel-sec', text('sec'), seconds, 78)}</div>
  ${average == null ? `<p class="hint center">${text('noAverage')}</p>` : `<button class="average" data-average>${escape(average.label)} ${formatDuration(average.value)}</button>`}`;
}

// ---- Clock ----

export function paintClock(form) {
  const dial = find('#dial');
  if (!dial) return;
  const at = form.at ?? Date.now();
  const d = new Date(at);
  const minutes = d.getMinutes();
  find('#minute-hand').setAttribute('transform', `rotate(${minutes * 6} 100 100)`);
  find('#hour-hand').setAttribute('transform', `rotate(${(d.getHours() % 12) * 30 + minutes / 2} 100 100)`);
  find('#clock-time').textContent = formatTime(at);
  find('#clock-day').textContent = formatDay(at) + (form.at == null ? `, ${text('now').toLowerCase()}` : '');
  dial.setAttribute('aria-valuenow', d.getHours() * 60 + minutes);
  dial.setAttribute('aria-valuetext', `${formatDay(at)} ${formatTime(at)}`);
  const picker = find('#picker');
  const local = (time) => new Date(time - new Date(time).getTimezoneOffset() * MINUTE).toISOString().slice(0, 16);
  // Leave the phone's own picker alone while it is open.
  if (document.activeElement !== picker) {
    picker.value = local(at);
    picker.max = local(Date.now());
  }
}

// A time in the future is not possible, so it becomes "now".
export function setTime(form, time) {
  hint(text('turn'));
  form.at = time == null || Number.isNaN(time) || time >= toMinute(Date.now()) ? null : time;
  paintClock(form);
}
function hint(words) {
  const box = find('#clock-hint');
  if (box && box.textContent !== words) box.textContent = words;
}

// Lets the user choose a picture and sets the clock to when it was taken. The picture is only read, never kept.
export function choosePicture(form, changed) {
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = 'image/*';
  input.hidden = true;
  document.querySelector('#picture-input')?.remove();
  input.id = 'picture-input';
  input.onchange = async () => {
    const [file] = input.files;
    input.remove();
    if (!file) return;
    const dial = find('#dial');
    hint(text('pictureReading'));
    const time = await file.arrayBuffer().then((data) => pictureTime(new Uint8Array(data)), () => null);
    if (!dial || find('#dial') !== dial) return; // the screen has changed meanwhile
    if (time == null) return hint(text('pictureNoTime'));
    setTime(form, toMinute(time));
    hint(fill('pictureTime', `${formatDay(time)}, ${formatTime(time)}`));
    changed();
  };
  document.body.append(input); // Safari forgets inputs that are not in the page
  input.click();
}
export const moveTime = (form, minutes) => setTime(form, toMinute(form.at ?? Date.now()) + minutes * MINUTE);

export function startClock(form, changed) {
  const dial = find('#dial');
  const picker = find('#picker');
  let last = null;
  let rest = 0;
  const angle = (event) => {
    const box = dial.getBoundingClientRect();
    return (Math.atan2(event.clientX - box.left - box.width / 2, box.top + box.height / 2 - event.clientY) * 180) / Math.PI;
  };
  dial.onpointerdown = (event) => {
    dial.setPointerCapture(event.pointerId);
    last = angle(event);
    rest = 0;
  };
  dial.onpointermove = (event) => {
    if (last == null) return;
    const now = angle(event);
    let turned = now - last;
    last = now;
    if (turned > 180) turned -= 360;
    if (turned < -180) turned += 360;
    rest += turned / 6; // 6 degrees are one minute
    const minutes = Math.trunc(rest + Math.sign(rest) * 1e-6);
    if (minutes) {
      rest -= minutes;
      moveTime(form, minutes);
    }
  };
  dial.onpointerup = dial.onpointercancel = () => {
    last = null;
    changed();
  };
  dial.onkeydown = (event) => {
    const minutes = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1, PageDown: -60, PageUp: 60 }[event.key];
    if (!minutes) return;
    event.preventDefault();
    moveTime(form, minutes);
    changed();
  };
  picker.onclick = () => {
    try {
      picker.showPicker();
    } catch {
      // Not every browser has it. There the tap itself opens the picker.
    }
  };
  picker.onchange = () => {
    setTime(form, new Date(picker.value).getTime());
    changed();
  };
  picker.onblur = () => paintClock(form);
  paintClock(form);
}

// ---- Duration wheels ----

export function startWheels(form, fieldId, changed) {
  const wheels = [find('#wheel-min'), find('#wheel-sec')];
  const rowHeight = () => wheels[0].firstElementChild.offsetHeight;
  const shown = [Math.floor(form.values[fieldId] / 60), form.values[fieldId] % 60];
  const mark = (i, n) => {
    wheels[i].querySelector('.on')?.classList.remove('on');
    wheels[i].children[n].classList.add('on');
    wheels[i].setAttribute('aria-valuenow', n);
  };
  wheels.forEach((wheel, i) => {
    wheel.scrollTop = shown[i] * rowHeight();
    mark(i, shown[i]);
    wheel.onscroll = () => {
      const n = Math.max(0, Math.min(wheel.children.length - 1, Math.round(wheel.scrollTop / rowHeight())));
      if (n === shown[i]) return;
      shown[i] = n;
      mark(i, n);
      form.values[fieldId] = shown[0] * 60 + shown[1];
      form.durationTouched = true;
      changed();
    };
    wheel.onclick = (event) => {
      const n = [...wheel.children].indexOf(event.target);
      if (n >= 0) wheel.scrollTo({ top: n * rowHeight(), behavior: 'smooth' });
    };
    wheel.onkeydown = (event) => {
      const step = { ArrowUp: -1, ArrowDown: 1 }[event.key];
      if (!step) return;
      event.preventDefault();
      wheel.scrollTop = (shown[i] + step) * rowHeight();
    };
  });
}
