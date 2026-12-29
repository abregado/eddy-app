// The parts of the app that work without a browser: dates in pictures, the spreadsheet and the statistics.
// All data here is invented.
import test from 'node:test';
import assert from 'node:assert/strict';
import { pictureTime } from '../../web/js/picture.js';
import { compare, readSheet, writeSheet } from '../../web/js/sheet.js';
import { analyse, hoursOf, periodOf } from '../../web/js/stats.js';

const NOW = new Date(2026, 11, 28, 22, 0).getTime();
const at = (...parts) => new Date(...parts).getTime();
const join = (...parts) => Buffer.concat(parts.map((p) => Buffer.from(p, 'latin1')));

// ---- Pictures ----

function exif(tags, little = false) {
  const u16 = (n) => { const b = Buffer.alloc(2); b[little ? 'writeUInt16LE' : 'writeUInt16BE'](n); return b; };
  const u32 = (n) => { const b = Buffer.alloc(4); b[little ? 'writeUInt32LE' : 'writeUInt32BE'](n); return b; };
  const list = Object.entries(tags);
  let end = 26 + 2 + list.length * 12 + 4;
  const texts = [];
  const rows = list.map(([tag, value]) => {
    const row = join(u16(Number(tag)), u16(2), u32(value.length + 1), u32(end));
    texts.push(join(value, '\0'));
    end += value.length + 1;
    return row;
  });
  return join(little ? 'II' : 'MM', u16(42), u32(8), u16(1), u16(0x8769), u16(4), u32(1), u32(26), u32(0), u16(list.length), ...rows, u32(0), ...texts);
}
const be32 = (n) => { const b = Buffer.alloc(4); b.writeUInt32BE(n); return b; };
const le32 = (n) => { const b = Buffer.alloc(4); b.writeUInt32LE(n); return b; };
const chunk = (name, data) => join(be32(data.length), name, data, be32(0));
const png = (...chunks) => join('\x89PNG\r\n\x1a\n', chunk('IHDR', Buffer.alloc(13)), ...chunks, chunk('IDAT', Buffer.alloc(50)), chunk('IEND', ''));
const segment = (data) => join('\xff\xe1', be32(data.length + 2).subarray(2), data);
const jpeg = (...segments) => join('\xff\xd8', ...segments, '\xff\xda', Buffer.alloc(50));
const TAKEN = '2026:12:28 14:32:10';

test('the time of a picture is found in every common format', () => {
  const local = at(2026, 11, 28, 14, 32, 10);
  const zoned = { 0x9003: TAKEN, 0x9011: '+01:00' };
  const utc = Date.UTC(2026, 11, 28, 13, 32, 10);
  const xmp = '<x:xmpmeta><rdf:Description><photoshop:DateCreated>2026-12-28T14:32:10+01:00</photoshop:DateCreated></rdf:Description></x:xmpmeta>';
  assert.equal(pictureTime(png(chunk('eXIf', exif(zoned))), NOW), utc, 'screenshot');
  assert.equal(pictureTime(png(chunk('eXIf', exif({ 0x9003: TAKEN }))), NOW), local, 'without a time zone');
  assert.equal(pictureTime(png(chunk('iTXt', join('XML:com.adobe.xmp\0\0\0\0\0', xmp))), NOW), utc, 'older screenshot');
  assert.equal(pictureTime(jpeg(segment(join('Exif\0\0', exif(zoned, true)))), NOW), utc, 'photo');
  assert.equal(pictureTime(jpeg(segment(join('http://ns.adobe.com/xap/1.0/\0', '<a exif:DateTimeOriginal="2026-12-28T14:32:10"/>'))), NOW), local);
  assert.equal(pictureTime(join(be32(24), 'ftypheic', Buffer.alloc(300), 'Exif', be32(1), 'Exif\0\0', exif(zoned), Buffer.alloc(99)), NOW), utc, 'HEIC');
  const data = exif(zoned);
  assert.equal(pictureTime(join('RIFF', le32(0), 'WEBP', 'EXIF', le32(data.length), data), NOW), utc, 'WebP');
});

test('a picture without a usable time gives none', () => {
  for (const [name, bytes] of Object.entries({
    nothing: png(), empty: Buffer.alloc(0), text: Buffer.from('hello, this is not a picture at all'),
    'only the date of the last change': png(chunk('eXIf', exif({ 0x0132: TAKEN }))),
    zeros: png(chunk('eXIf', exif({ 0x9003: '0000:00:00 00:00:00' }))),
    future: png(chunk('eXIf', exif({ 0x9003: '2031:01:01 10:00:00' }))),
    'cut off': png(chunk('eXIf', exif({ 0x9003: TAKEN }).subarray(0, 30))),
  })) assert.equal(pictureTime(bytes, NOW), null, name);
});

// ---- Spreadsheet ----

const HEAD = 'Date;Time;Dauer;Anfallsart;Symptome/Besonderheiten/Bemerkungen';
const read = (...rows) => readSheet(Buffer.from([HEAD, ...rows].join('\r\n')), NOW);
const stored = (items) => items.map(({ entry }) => ({ ...entry, createdAt: NOW, updatedAt: NOW }));

test('rows become seizures and notes', () => {
  const { entries, problems } = read(
    '03.12.2026;14:32;1:30;Grosser anfall, aus dem Schlaf;Blick nach links',
    '04.12.2026;06:05;45 Sek;Kleiner Anfall, aus dem Wachen;',
    '05.12.2026;9:15;;;"Neues Medikament; morgens\nund ""abends"""',
    '06.12.2026;9:15;2m 05s;Großer Anfall, aus dem Wachen;',
  );
  assert.deepEqual(problems, []);
  assert.deepEqual(entries.map(({ entry: { id, ...rest } }) => rest), [
    { type: 'seizure', at: at(2026, 11, 3, 14, 32), values: { size: 'big', state: 'asleep', duration: 90, note: 'Blick nach links' } },
    { type: 'seizure', at: at(2026, 11, 4, 6, 5), values: { size: 'small', state: 'awake', duration: 45 } },
    { type: 'note', at: at(2026, 11, 5, 9, 15), values: { note: 'Neues Medikament; morgens\nund "abends"' } },
    { type: 'seizure', at: at(2026, 11, 6, 9, 15), values: { size: 'big', state: 'awake', duration: 125 } },
  ]);
  for (const { entry } of entries) assert.match(entry.id, /^[\w-]{8,64}$/, 'the server accepts the id');
});

// The form in which Numbers exports the parents' spreadsheet. The words are invented.
test('the parents\' spreadsheet is read, with its signs, stray days and empty cells', () => {
  const file = Buffer.from(`\ufeff${[
    'Datum ,Uhrzeit,Dauer,Anfallsart,Symptome/Besonderheiten/Bemerkungen',
    '2020-01-02 06:20:00,1904-01-01 06:20:00,0:01:00,"● großer Anfall, aus dem Schlaf",a',
    '2020-01-03 16:33:00,1904-01-01 16:33:00,0:00:45,"○ Großer Anfall, aus dem Wachen",b',
    '2020-01-04 03:00:00,1904-01-01 03:00:00,0:00:10,– Aura,c',
    '2020-01-05 11:30:00,1904-01-01 11:30:00,0:00:15,"□ Kleiner Anfall, aus dem Wachen",d',
    '2020-01-06 02:30:00,1904-01-01 02:30:00,,"■ Kleiner Anfall, aus dem Schlaf",e',
    '2020-01-07 18:30:45,1904-01-01 18:30:45,,,f',
    '2020-01-08 00:00:00,1904-01-01 00:00:00,,,midnight',
    '2020-01-09 00:00:00,,,,no time',
  ].join('\r\n')}\r\n`);
  const { entries, problems } = readSheet(file, NOW);
  assert.deepEqual(problems, []);
  assert.deepEqual(entries.map(({ entry: { type, at: time, values } }) => [type, time, values]), [
    ['seizure', at(2020, 0, 2, 6, 20), { size: 'big', state: 'asleep', duration: 60, note: 'a' }],
    ['seizure', at(2020, 0, 3, 16, 33), { size: 'big', state: 'awake', duration: 45, note: 'b' }],
    ['seizure', at(2020, 0, 4, 3, 0), { duration: 10, note: 'Aura\nc' }],
    ['seizure', at(2020, 0, 5, 11, 30), { size: 'small', state: 'awake', duration: 15, note: 'd' }],
    ['seizure', at(2020, 0, 6, 2, 30), { size: 'small', state: 'asleep', note: 'e' }],
    ['note', at(2020, 0, 7, 18, 30), { note: 'f' }],
    ['note', at(2020, 0, 8), { note: 'midnight' }],
    ['note', at(2020, 0, 9), { timeUnknown: true, note: 'no time\nUhrzeit unbekannt' }],
  ]);
  assert.ok(entries.every((item) => !item.unclear));
  const there = stored(entries);
  assert.equal(compare(readSheet(file, NOW).entries, there).known.length, 8);
  const own = writeSheet(there, false);
  assert.equal(compare(readSheet(Buffer.from(own), NOW).entries, there).known.length, 8);
  assert.match(own, /^\ufeffDatum,Uhrzeit,.*\r\n2020-01-02,06:20,0:01:00,"● Großer Anfall, aus dem Schlaf",a\r\n/);
  assert.match(own, /03:00,0:00:10,Anfall,"Aura\nc"/);
});

test('a kind of seizure in doubt is not decided', () => {
  for (const kind of ['Aura, dann großer Anfall', 'Großer Anfall?', 'Großer Anfall oder kleiner Anfall']) assert.match(read(`03.12.2026;14:32;;${kind};`).entries[0].entry.values.note, /^Anfallsart: /, kind);
});

test('dates, times and lengths can be written in many ways', () => {
  const dates = ['3.12.26', '2026-12-03', '3. Dezember 2026', 'Do., 3. Dez. 2026', 'Dec 3, 2026', 'Thursday, 3 December 2026', '03/12/2026'];
  for (const date of dates) assert.equal(read(`${date};14:32;;;x`).entries[0]?.entry.at, at(2026, 11, 3, 14, 32), date);
  for (const [date, time] of [['3.12.2026 14:32', ''], ['3.12.2026, 14:32:00', ''], ['3.12.2026', '2:32 PM'], ['3.12.2026', '14.32 Uhr'], ['3.12.2026 00:00:00', '14:32']]) {
    assert.equal(read(`${date};${time};;;x`).entries[0]?.entry.at, at(2026, 11, 3, 14, 32), `${date} ${time}`);
  }
  const lengths = { '1:30': 90, '01:30': 90, '0:01:30': 90, '1m 30s': 90, '1 Min. 30 Sek.': 90, '1,5 min': 90, '90s': 90, '2 Minuten und 5 Sekunden': 125, "1'30\"": 90, '1 Std. 2 Min.': 3720, '1h': 3600 };
  for (const [words, seconds] of Object.entries(lengths)) assert.equal(read(`3.12.2026;14:32;${words.replaceAll('"', '″')};;`).entries[0].entry.values.duration, seconds, words);
});

test('the order of day and month is taken from the whole file', () => {
  const day = (rows) => rows.entries.map(({ entry }) => new Date(entry.at).toDateString());
  assert.deepEqual(day(read('3/4/2026;1:00;;;x', '3/14/2026;1:00;;;x')), ['Wed Mar 04 2026', 'Sat Mar 14 2026']);
  assert.equal(read('3/4/2026;1:00;;;x').unsureOrder, true);
  assert.equal(read('14/3/2026;1:00;;;x', '3/4/2026;1:00;;;x').unsureOrder, false);
});

test('nothing is guessed: unclear words are kept, unreadable rows are reported', () => {
  const { entries, problems } = read(
    '03.12.2026;14:32;90;Absence;müde', '03.12.2026;15:00;ca. 2 min;Grosser anfall;', '04.12.2026;;1:00;Kleiner anfall;', '',
    '31.02.2026;10:00;;;x', ';10:00;;;ohne Datum', '05.12.2026;abends;;;x', '05.12.2027;10:00;;;x', '06.12.2026;10:00;;;', '3. Dez.;10:00;;;x',
  );
  assert.deepEqual(entries.map(({ entry }) => entry.values), [
    { note: 'müde\nAnfallsart: Absence\nDauer: 90' }, { size: 'big', duration: 120, note: 'Dauer: ca. 2 min' },
    { size: 'small', duration: 60, timeUnknown: true, note: 'Uhrzeit unbekannt' },
  ]);
  assert.deepEqual(entries.map((item) => [item.noTime, item.unclear]), [[false, true], [false, true], [true, false]]);
  assert.deepEqual(problems.map((p) => [p.line, p.reason]), [[6, 'date'], [7, 'noDate'], [8, 'time'], [9, 'future'], [10, 'empty'], [11, 'date']]);
});

test('files in other forms are read or refused with a reason', () => {
  const row = '03.12.2026;14:32;;;müde ä ö ü ß';
  const text = `Tabelle 1\n${HEAD}\n${row}\n`;
  const note = (bytes) => readSheet(bytes, NOW).entries[0].entry.values.note;
  assert.equal(note(Buffer.from(`\ufeff${text}`)), 'müde ä ö ü ß');
  assert.equal(note(Buffer.from(text, 'latin1')), 'müde ä ö ü ß');
  assert.equal(note(Buffer.from(`\ufeff${text}`, 'utf16le')), 'müde ä ö ü ß');
  assert.equal(note(Buffer.from(text.replace('müde ä ö ü ß', 'm\x9fde'), 'latin1')), 'müde', 'old Mac encoding');
  assert.equal(note(Buffer.from('Date,Time,Dauer,Anfallsart,Symptome,Besonderheiten,Bemerkungen\n2026-12-03,14:32,,,a,,"b, c"')), 'a\nb, c');
  assert.equal(readSheet(Buffer.from('PK\x03\x04...'), NOW).error, 'package');
  assert.equal(readSheet(Buffer.from('a;b\n1;2'), NOW).error, 'columns');
});

const names = (groups) => Object.fromEntries(Object.entries(groups).map(([name, list]) => [name, list.length]));

test('importing twice adds nothing, also after changes in the app', () => {
  const rows = ['03.12.2026;14:32;1:30;Grosser anfall, aus dem Schlaf;a', '03.12.2026;14:32;;;same minute, first', '03.12.2026;14:32;;;same minute, second', '04.12.2026;;;;b'];
  const { entries } = read(...rows, rows[0]);
  const first = compare(entries, []);
  assert.deepEqual(names(first), { fresh: 4, known: 1, deleted: 0, similar: 0 }, 'a row that is there twice counts once');
  const there = stored(first.fresh);
  assert.deepEqual(names(compare(entries, there)), { fresh: 0, known: 5, deleted: 0, similar: 0 });
  // Written differently, but the same.
  assert.equal(compare(read('2026-12-03;2:32 PM;90 s;Großer Anfall, aus dem Schlaf; a ').entries, there).known.length, 1);
  there[0].values = { ...there[0].values, note: 'corrected in the app' };
  there[1].deletedAt = NOW;
  assert.deepEqual(names(compare(entries, there)), { fresh: 0, known: 4, deleted: 1, similar: 0 });
  // One of two notes in the same minute is new.
  assert.deepEqual(names(compare(entries, [there[2]])), { fresh: 3, known: 2, deleted: 0, similar: 0 });
});

test('an event that was logged in the app is not added again from the sheet', () => {
  const logged = { id: 'logged-in-app', type: 'seizure', at: at(2026, 11, 3, 14, 32, 40), values: { size: 'big' } };
  assert.deepEqual(names(compare(read('03.12.2026;14:32;1:30;Grosser anfall;').entries, [logged])), { fresh: 0, known: 0, deleted: 0, similar: 1 });
  assert.deepEqual(names(compare(read('03.12.2026;14:32;;Grosser anfall;').entries, [logged])), { fresh: 0, known: 1, deleted: 0, similar: 0 });
});

test('an exported file can be imported again without doubles', () => {
  const { entries } = read('03.12.2026;14:32;1:30;Grosser anfall, aus dem Schlaf;"a; ""b""\nc"', '04.12.2026;;;Kleiner anfall;b', '05.12.2026;10:00;;;note, with comma', '06.12.2026;10:00;;Anfall;', '07.12.2026;10:00;1:02:03;aus dem Wachen;');
  const app = stored(entries).map((entry, i) => ({ ...entry, id: `other-${i}00000` }));
  const extra = { id: 'toilet-0001', type: 'toilet', at: NOW, values: {} };
  for (const german of [true, false]) {
    const file = writeSheet([...app, extra], german);
    const back = readSheet(Buffer.from(file), NOW);
    assert.deepEqual(back.problems, []);
    assert.deepEqual(back.entries.map(({ entry }) => entry.values), app.map((e) => e.values));
    assert.deepEqual(names(compare(back.entries, app)), { fresh: 0, known: 5, deleted: 0, similar: 0 });
  }
  assert.match(writeSheet(app, true), /03\.12\.2026;14:32;0:01:30;"● Großer Anfall, aus dem Schlaf";/);
});

// ---- Statistics ----

const seizure = (time, duration, more) => ({ type: 'seizure', at: time, values: { size: 'big', duration, ...more } });

test('statistics show every month of the period, and the mean number counts full months only', () => {
  const list = [seizure(at(2026, 9, 10, 8), 60), seizure(at(2026, 10, 2, 8), 100), seizure(at(2026, 10, 3, 23), 200), seizure(at(2026, 11, 1, 8), 30), seizure(at(2026, 11, 2), 30, { timeUnknown: true })];
  const show = (entries, choice) => analyse(entries, periodOf(choice, NOW), NOW);
  const all = show(list, { months: 6 });
  assert.deepEqual(all.rows.map((row) => [row.count, row.partial]), [[1, true], [2, false], [2, true]]);
  assert.equal(all.count.mean, 2);
  assert.equal(all.length.mean, 84);
  const { hours, untimed } = hoursOf(all.seizures);
  assert.deepEqual([hours[8], hours[23], hours[0], untimed], [3, 1, 0, 1]);
  const young = show(list.slice(3), { months: 6 });
  assert.deepEqual([young.count.mean, young.length.mean], [null, 30]);
  assert.equal(show([], { months: 6 }).rows.length, 1);

  // Both days of an own period count, in any order. A month that is cut off is shown, but not in the mean.
  for (const [from, to] of [['2026-10-10', '2026-11-02'], ['2026-11-02', '2026-10-10']]) {
    const own = show(list, { months: 0, from, to });
    assert.deepEqual(own.rows.map((row) => [row.count, row.partial]), [[1, true], [1, true]]);
    assert.equal(own.length.mean, 80);
  }
  assert.deepEqual(show(list, { months: 0, from: '2020-01-01', to: '2020-12-31' }).rows, []);
});

test('a period in several years has a trend of its last six months and one of everything', () => {
  // One seizure in every month of 2024, one more in every month after that.
  const list = [];
  for (let month = 0; at(2024, month, 1) < NOW; month++) {
    for (let n = 0; n <= Math.max(0, month - 11); n++) list.push(seizure(at(2024, month, 1 + n), 60));
  }
  const trends = (choice) => {
    const { trends: found, ahead } = analyse(list, periodOf(choice, NOW), NOW);
    return [found.map((trend) => trend.months.length), ahead];
  };
  assert.deepEqual(trends({ months: 0, from: '2024-01-01', to: '' }), [[6, 35], true]);
  assert.deepEqual(trends({ months: 0, from: '2024-01-01', to: '2025-12-31' }), [[6, 24], false]);
  assert.deepEqual(trends({ months: 0, from: '2025-01-01', to: '2025-12-31' }), [[12], false]);
  assert.deepEqual(trends({ months: 0, from: '2025-10-01', to: '2026-02-28' }), [[5], false]); // the six months would be the same
  assert.deepEqual(trends({ months: 6 }), [[6], true]);
});
