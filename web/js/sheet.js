// Reads and writes the parents' spreadsheet as CSV, which Numbers and Excel can open and export.
// Nothing here draws or saves. What cannot be read for certain is reported, never guessed.
//
// Columns: date, time, duration, kind of seizure, and one or more columns of free text.
// A row with a kind or a duration is a seizure. A row with only text is a note.

export const COLUMNS = ['Datum', 'Uhrzeit', 'Dauer', 'Anfallsart', 'Symptome/Besonderheiten/Bemerkungen'];
export const NO_TIME = 'Uhrzeit unbekannt';
// The words of the parents' spreadsheet, with the sign that it puts in front.
const SIZES = { big: 'Großer Anfall', small: 'Kleiner Anfall' };
const STATES = { asleep: 'aus dem Schlaf', awake: 'aus dem Wachen' };
const SIGNS = { 'big asleep': '● ', 'big awake': '○ ', 'small asleep': '■ ', 'small awake': '□ ' };
const kindWords = ({ size, state }) => (SIGNS[`${size} ${state}`] ?? '') + [SIZES[size] ?? 'Anfall', STATES[state]].filter(Boolean).join(', ');

// ---- The file ----

export function decode(bytes) {
  if (bytes[0] === 0xff && bytes[1] === 0xfe) return new TextDecoder('utf-16le').decode(bytes);
  if (bytes[0] === 0xfe && bytes[1] === 0xff) return new TextDecoder('utf-16be').decode(bytes);
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    // An older encoding. The right one is the one that shows more German letters.
    const german = (text) => text.match(/[äöüÄÖÜß]/g)?.length ?? 0;
    const [windows, mac] = ['windows-1252', 'macintosh'].map((name) => new TextDecoder(name).decode(bytes));
    return german(mac) > german(windows) ? mac : windows;
  }
}

export function parseCsv(text, separator) {
  const rows = [];
  let row = [];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (quoted) {
      if (char !== '"') cell += char;
      else if (text[i + 1] === '"') { cell += '"'; i++; } else quoted = false;
    } else if (char === '"' && !cell) quoted = true;
    else if (char === separator) { row.push(cell); cell = ''; }
    else if (char === '\n' || char === '\r') {
      if (char === '\r' && text[i + 1] === '\n') i++;
      rows.push([...row, cell]);
      row = [];
      cell = '';
    } else cell += char;
  }
  if (cell || row.length) rows.push([...row, cell]);
  return rows;
}

const tidy = (cell) => (cell ?? '').replace(/[\u00a0\u202f\u2009]/g, ' ').trim();

const HEADERS = [
  ['date', /^(date|datum|tag)\b/i],
  ['time', /^(time|uhrzeit|zeit)\b/i],
  ['duration', /^(dauer|duration|length)\b/i],
  ['kind', /^(anfallsart|anfallstyp|art|typ|type|seizure type)\b/i],
  ['text', /symptom|besonderheit|bemerkung|notiz|\bnotes?\b|kommentar|comment/i],
];

// The table may start below its name, so the first rows are searched for the headings.
function findTable(text) {
  for (const separator of [';', ',', '\t']) {
    const rows = parseCsv(text, separator);
    for (let i = 0; i < Math.min(rows.length, 10); i++) {
      const columns = { text: [] };
      rows[i].forEach((cell, c) => {
        const name = HEADERS.find(([, pattern]) => pattern.test(tidy(cell)))?.[0];
        if (name === 'text') columns.text.push(c);
        else if (name) columns[name] ??= c;
      });
      if (columns.date != null && (columns.text.length || columns.kind != null)) return { columns, rows: rows.slice(i + 1) };
    }
  }
  return null;
}

// ---- The cells ----

const MONTHS = ['jan', 'feb', 'mär|mar|mrz|maer', 'apr', 'mai|may', 'jun', 'jul', 'aug', 'sep', 'okt|oct', 'nov', 'dez|dec'].map((names) => new RegExp(`^(${names})`, 'i'));
const monthOf = (name) => MONTHS.findIndex((pattern) => pattern.test(name)) + 1;
const SLASHES = /^(\d{1,2})[/-](\d{1,2})[/-](\d{4}|\d\d)(?!\d)/;
const withoutWeekday = (text) => text.replace(/^(mo|di|mi|do|fr|sa|so|tu|we|th|su)[a-z]*\.?,?\s+/i, '');

// Returns { year, month, day, rest }, where rest is what follows the date, such as a time.
function parseDate(cell, dayFirst) {
  const text = withoutWeekday(cell);
  let m;
  let date;
  if ((m = text.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})(?!\d)/))) date = [m[1], m[2], m[3]];
  else if ((m = text.match(/^(\d{1,2})\.\s?(\d{1,2})\.\s?(\d{4}|\d\d)(?!\d)/))) date = [m[3], m[2], m[1]];
  else if ((m = text.match(SLASHES))) date = dayFirst ? [m[3], m[2], m[1]] : [m[3], m[1], m[2]];
  else if ((m = text.match(/^(\d{1,2})\.?\s*([a-zä]{3,})\.?,?\s+(\d{4}|\d\d)(?!\d)/i))) date = [m[3], monthOf(m[2]), m[1]];
  else if ((m = text.match(/^([a-zä]{3,})\.?\s+(\d{1,2}),?\s+(\d{4})(?!\d)/i))) date = [m[3], monthOf(m[1]), m[2]];
  else return null;
  let [year, month, day] = date.map(Number);
  if (year < 100) year += 2000;
  const real = new Date(year, month - 1, day);
  if (year < 1990 || real.getMonth() !== month - 1 || real.getDate() !== day) return null;
  return { year, month, day, rest: text.slice(m[0].length).replace(/^(,|T|\s|um\b|at\b)+/i, '') };
}

// Numbers and Excel store a time as a moment on some day, and may export it with that day, such as 1904-01-01 06:20:00.
const withoutDay = (text) => text.replace(/^(\d{4}-\d\d-\d\d|\d\d?\.\d\d?\.\d{4}|\d\d?\/\d\d?\/\d{4}),?[T\s]+/, '');

function parseTime(text) {
  let m = text.match(/^(\d{1,2})[:.](\d\d)(?:[:.]\d\d)?\s*(uhr|[ap]\.?m\.?)?$/i);
  if (!m && (m = text.match(/^(\d{1,2})\s*(uhr|[ap]\.?m\.?)$/i))) m = [m[0], m[1], '0', m[2]];
  if (!m) return null;
  let hour = Number(m[1]);
  const minute = Number(m[2]);
  const half = m[3]?.[0].toLowerCase();
  if (half === 'a' || half === 'p') {
    if (hour < 1 || hour > 12) return null;
    hour = (hour % 12) + (half === 'p' ? 12 : 0);
  }
  return hour < 24 && minute < 60 ? { hour, minute } : null;
}

const UNIT = /(\d+(?:[.,]\d+)?)\s*(h|std|stunden?|hours?|m|min|mins|minuten?|minutes?|s|sek|secs?|sekunden?|seconds?)(?![a-z])\.?/gi;
// Seconds, or null. A number without a unit could be minutes or seconds, so it counts as unreadable.
function parseDuration(text) {
  const m = text.match(/^(?:(\d{1,2}):)?(\d{1,3}):(\d\d)$/);
  if (m) return Number(m[3]) < 60 ? Number(m[1] ?? 0) * 3600 + Number(m[2]) * 60 + Number(m[3]) : null;
  let total = 0;
  const rest = text.replace(/["″]|''/g, ' s').replace(/['′]/g, ' m ').replace(UNIT, (_, number, unit) => {
    total += Number(number.replace(',', '.')) * { h: 3600, m: 60, s: 1 }[unit[0].toLowerCase().replace(/[^hm]/, 's')] * (/^st/i.test(unit) ? 3600 : 1);
    return '';
  });
  return /[^\s,]/.test(rest.replace(/\b(und|and)\b/gi, '')) || !total || total > 86400 ? null : Math.round(total);
}
const ABOUT = /^(ca\.?|circa|etwa|ungefähr|about|approx\.?|~)\s*/i;

function parseKind(text) {
  const plain = text.toLowerCase().replaceAll('ß', 'ss');
  const either = (a, b) => (a.test(plain) === b.test(plain) ? null : a.test(plain));
  const sizes = Object.entries({ big: /\b(gross|gr\.|big|large)/, small: /\b(klein|kl\.|small)/, aura: /\baura\b/ }).filter(([, words]) => words.test(plain));
  const asleep = either(/schlaf|sleep/, /\bwach|awake/);
  return {
    ...(sizes.length === 1 && sizes[0][0] !== 'aura' && { size: sizes[0][0] }), ...(asleep != null && { state: asleep ? 'asleep' : 'awake' }),
    // Everything was understood if nothing but the known words and signs is left. A question mark is a doubt to keep.
    aura: sizes.length === 1 && sizes[0][0] === 'aura',
    clear: sizes.length < 2 && !plain.replace(/\b(grosser|gross|kleiner|klein|big|small|large|aura|anfall|seizure|aus|dem|im|schlaf|schlafend|wachen|wach|wachzustand|awake|asleep|sleeping|sleep|from|while)\b/g, '').replace(/[^\p{L}\p{N}?]/gu, ''),
  };
}

// ---- Reading ----

// The same row always gets the same id, on every device. So an import can be repeated without doubles.
function makeId(text) {
  const half = (seed) => { // cyrb53
    let a = 0xdeadbeef ^ seed;
    let b = 0x41c6ce57 ^ seed;
    for (let i = 0; i < text.length; i++) {
      const code = text.charCodeAt(i);
      a = Math.imul(a ^ code, 2654435761);
      b = Math.imul(b ^ code, 1597334677);
    }
    a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
    b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
    return (b >>> 0).toString(16).padStart(8, '0') + (a >>> 0).toString(16).padStart(8, '0');
  };
  return `sheet-${half(1)}${half(2)}`;
}
const sameWords = (text) => (text ?? '').replace(/\s+/g, ' ').trim();

// Returns { error } or { entries, problems, unsureOrder }.
// entries: [{ line, entry, noTime, unclear }], problems: [{ line, reason, raw }]. line counts like Numbers does, with the headings as 1.
export function readSheet(bytes, now) {
  if (bytes[0] === 0x50 && bytes[1] === 0x4b) return { error: 'package' }; // a Numbers or Excel file, or a zip
  const table = findTable(decode(bytes));
  if (!table) return { error: 'columns' };
  const { columns, rows } = table;
  const cell = (row, name) => (columns[name] == null ? '' : tidy(row[columns[name]]));

  // 3/4/2026 is April or March. One date with a day above 12 settles it for the whole file.
  const slashes = rows.map((row) => withoutWeekday(cell(row, 'date')).match(SLASHES)).filter(Boolean);
  const monthFirst = slashes.some((m) => m[2] > 12) && !slashes.some((m) => m[1] > 12);
  const unsureOrder = slashes.length > 0 && !monthFirst && !slashes.some((m) => m[1] > 12);

  const entries = [];
  const problems = [];
  rows.forEach((row, i) => {
    const line = i + 2;
    if (!row.some(tidy)) return;
    const problem = (reason) => problems.push({ line, reason, raw: row.map(tidy).filter(Boolean).join(' | ') });
    const words = columns.text.map((c) => tidy(row[c])).filter(Boolean);
    const kindCell = cell(row, 'kind');
    const durationCell = cell(row, 'duration');
    if (!words.length && !kindCell && !durationCell) return problem('empty');
    if (!cell(row, 'date')) return problem('noDate');
    const date = parseDate(cell(row, 'date'), !monthFirst);
    if (!date) return problem('date');

    let time = null;
    const timeCell = cell(row, 'time');
    if (timeCell) {
      time = parseTime(withoutDay(timeCell)); // this column counts, because it is the time that the parents see
      if (!time) return problem('time');
    } else if (date.rest && !/^0?0:00(:00)?$/.test(date.rest)) { // a date without a time is often written as midnight
      time = parseTime(date.rest);
      if (!time) return problem('date');
    }
    const at = new Date(date.year, date.month - 1, date.day, time?.hour ?? 0, time?.minute ?? 0).getTime();
    if (at > now) return problem('future');

    const values = {};
    const extra = [];
    if (kindCell) {
      const { clear, aura, ...kind } = parseKind(kindCell);
      // The app has no such kind. Whether the seizure was big or small stays open, because the row does not say it.
      if (aura && !/\baura\b/i.test(words.join('\n'))) words.unshift('Aura');
      Object.assign(values, kind);
      if (!clear) extra.push(`Anfallsart: ${kindCell}`);
    }
    if (durationCell) {
      const duration = parseDuration(durationCell.replace(ABOUT, ''));
      if (duration) values.duration = duration;
      if ((!duration && !/^[0:.,\s]*(s|m|min|sek)?$/i.test(durationCell)) || ABOUT.test(durationCell)) extra.push(`Dauer: ${durationCell}`);
    }
    const unclear = extra.length > 0;
    if (!time) {
      values.timeUnknown = true;
      if (!words.join('\n').includes(NO_TIME)) extra.push(NO_TIME);
    }
    const note = [...words, ...extra.filter((line) => !words.join('\n').includes(line))].join('\n');
    if (note) values.note = note;
    const type = kindCell || durationCell ? 'seizure' : 'note';
    const clock = time ? `${time.hour}:${time.minute}` : '';
    const id = makeId([type, date.year, date.month, date.day, clock, values.size, values.state, values.duration, sameWords(note)].join('|'));
    entries.push({ line, noTime: !time, unclear, entry: { id, type, at, values } });
  });
  return { entries, problems, unsureOrder };
}

const minute = (time) => Math.floor(time / 6e4);
const content = ({ type, at, values: v }) => [type, minute(at), v.size, v.state, v.duration, sameWords(v.note)].join('|');

// Sorts what was read by what is already there. all: every entry on this device, with the deleted ones.
//   fresh    not there yet
//   known    there already, or twice in the file
//   deleted  was imported before and then deleted
//   similar  the same kind of event in the same minute is there, but it says something else
export function compare(read, all) {
  const ids = new Map(all.map((entry) => [entry.id, entry]));
  const live = all.filter((entry) => !entry.deletedAt && !entry.example);
  const byContent = Map.groupBy ? Map.groupBy(live, content) : live.reduce((map, e) => map.set(content(e), [...(map.get(content(e)) ?? []), e]), new Map());
  const used = new Set();
  const result = { fresh: [], known: [], deleted: [], similar: [] };
  const left = [];
  const seen = new Set();
  for (const item of read) {
    const same = ids.get(item.entry.id);
    const twin = byContent.get(content(item.entry))?.[0];
    if (seen.has(item.entry.id)) result.known.push(item);
    else if (same && !same.deletedAt) { used.add(same.id); result.known.push(item); }
    else if (twin) { used.add(twin.id); result.known.push(item); }
    else if (same) result.deleted.push(item);
    else left.push(item);
    seen.add(item.entry.id);
  }
  const taken = new Set(live.filter((entry) => !used.has(entry.id)).map((entry) => `${entry.type}|${minute(entry.at)}`));
  for (const item of left) result[!item.noTime && taken.has(`${item.entry.type}|${minute(item.entry.at)}`) ? 'similar' : 'fresh'].push(item);
  return result;
}

// ---- Writing ----

export const fitsSheet = (entry) => (entry.type === 'seizure' || entry.type === 'note') && !entry.example;

// german: dates like 31.12.2026 and semicolons, as a German Numbers or Excel expects. Otherwise 2026-12-31 and commas.
export function writeSheet(entries, german) {
  const separator = german ? ';' : ',';
  const two = (n) => String(n).padStart(2, '0');
  const quote = (cell) => (/["\r\n;,\t]/.test(cell) ? `"${cell.replaceAll('"', '""')}"` : cell);
  const rows = entries.filter(fitsSheet).sort((a, b) => a.at - b.at).map(({ type, at, values: v }) => {
    const d = new Date(at);
    const date = german ? `${two(d.getDate())}.${two(d.getMonth() + 1)}.${d.getFullYear()}` : `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
    return [
      date, v.timeUnknown ? '' : `${two(d.getHours())}:${two(d.getMinutes())}`,
      type === 'seizure' && v.duration ? `${Math.floor(v.duration / 3600)}:${two(Math.floor(v.duration / 60) % 60)}:${two(v.duration % 60)}` : '', type === 'seizure' ? kindWords(v) : '', v.note ?? '',
    ];
  });
  // The mark at the start tells Excel that the file is UTF-8.
  return `\ufeff${[COLUMNS, ...rows].map((row) => row.map(quote).join(separator)).join('\r\n')}\r\n`;
}
