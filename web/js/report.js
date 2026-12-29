// Lays out the report for medical professionals: A4, black on white, no personal data.
// Everything personal is an empty line to fill in by hand after printing.
import { createPdf, textWidth, wrap, WIDTH, HEIGHT } from './pdf.js';
import { analyse, mean, monthStart, periodOf, TREND_MONTHS, LINK_WEEKS } from './stats.js';
import { describe } from './describe.js';
import { TYPES } from './events.js';
import { text, pick, fill, getLanguage, formatDate, formatDuration, formatNumber, timeOf } from './text.js';

const LEFT = 48;
const RIGHT = WIDTH - 48;
const TOP = 64;
const BOTTOM = HEIGHT - 48;
const SMALL = 7.5;

const monthName = (time) => formatDate(time, { month: 'long', year: 'numeric' });
const longDay = (time) => formatDate(time, { day: 'numeric', month: 'long', year: 'numeric' });
const shortMonth = (time) => formatDate(time, { month: 'short' });
const length = (s) => (s == null ? '–' : formatDuration(Math.round(s)));
const decimal = (value) => (value == null ? '–' : formatNumber(value, { minimumFractionDigits: 1, maximumFractionDigits: 1 }));
const percent = (value, options) => (value == null ? '–' : formatNumber(value, { style: 'percent', maximumFractionDigits: 0, ...options }));
const against = (value, average) => (value == null || !average ? '–' : percent(value / average - 1, { signDisplay: 'exceptZero' }));

// options: { layout: 'list' | 'calendar', seizure, toilet, note, notes, table, charts, trend, link, period }, see periodOf()
// Returns the PDF file as bytes.
export function buildReport(entries, options, { now, demo }) {
  const pdf = createPdf(text('reportTitle'), ['de-DE', 'en-GB'][getLanguage()]);
  const period = periodOf(options.period, now);
  const stats = analyse(entries, period, now);
  const partly = (row) => (row.partial ? ` ${text(row.end > now ? 'soFar' : 'partly')}` : '');
  let y;

  function newPage() {
    pdf.addPage();
    // On every page, so that loose sheets can be told apart.
    pdf.text(LEFT, 38, text('personName'), { size: SMALL });
    pdf.line(LEFT + 32, 40, LEFT + 190, 40);
    pdf.text(LEFT + 200, 38, text('birthDate'), { size: SMALL });
    pdf.line(LEFT + 256, 40, LEFT + 336, 40);
    if (demo) pdf.text(RIGHT, 38, text('demoMark'), { size: SMALL, bold: true, align: 'right' });
    y = TOP;
  }
  const need = (height) => { if (y + height > BOTTOM) newPage(); };
  function heading(words, height = 60) {
    need(height + 34);
    y += 22;
    pdf.text(LEFT, y, words, { size: 13, bold: true });
    y += 8;
  }
  function paragraph(words, { size = 8.5, x = LEFT, width = RIGHT - LEFT, bold = false } = {}) {
    for (const line of wrap(words, width, size, bold)) {
      need(size * 1.35);
      y += size * 1.35;
      pdf.text(x, y, line, { size, bold });
    }
  }

  // columns: [{ name, width, align }], rows: arrays of text. Bold rows get a line above.
  // groups: [{ name, from, to }] are headings above several columns, given by their positions.
  function table(columns, rows, boldRows = [], groups = []) {
    const head = () => {
      if (groups.length) {
        y += 11;
        for (const { name, from, to } of groups) {
          const left = LEFT + columns.slice(0, from).reduce((sum, c) => sum + c.width, 0);
          const right = left + columns.slice(from, to + 1).reduce((sum, c) => sum + c.width, 0) - 4;
          pdf.text((left + right) / 2, y, name, { bold: true, align: 'center' });
          pdf.line(left, y + 4, right, y + 4);
        }
        y += 4;
      }
      row(columns.map((c) => c.name), true);
      pdf.line(LEFT, y, RIGHT, y, { width: 1 });
    };
    const row = (cells, bold) => {
      y += 11;
      let x = LEFT;
      columns.forEach(({ width, align = 'right' }, i) => {
        pdf.text(align === 'right' ? x + width - 4 : x, y, cells[i], { bold, align });
        x += width;
      });
      y += 4;
    };
    need(60);
    head();
    rows.forEach((cells, i) => {
      if (y + 15 > BOTTOM) { newPage(); head(); }
      if (boldRows.includes(i)) pdf.line(LEFT, y, RIGHT, y, { width: 1 });
      row(cells, boldRows.includes(i));
      if (!boldRows.includes(i)) pdf.line(LEFT, y, RIGHT, y, { width: 0.25 });
    });
  }

  function personalData() {
    y += 6;
    pdf.text(LEFT, y, text('reportTitle'), { size: 20, bold: true });
    pdf.text(RIGHT, y, `${text('created')} ${longDay(now)}`, { align: 'right' });
    y += 15;
    pdf.text(LEFT, y, `${text('period')}: ${fill('fromTo', longDay(period.from), longDay(period.to - 1))}`, { bold: true });
    y += 12;
    const width = (RIGHT - LEFT - 20) / 2;
    text('blanks').forEach((name, i) => {
      const x = LEFT + (i % 2) * (width + 20);
      pdf.text(x, y + 9, name, { size: SMALL });
      pdf.line(x, y + 30, x + width, y + 30);
      if (i % 2) y += 32;
    });
  }

  function overview() {
    const { rows: months, full, count, length: lengths } = stats;
    heading(text('overview'), 160);
    const columns = [
      { name: text('month'), width: 124, align: 'left' }, { name: text('total'), width: 44 },
      ...TYPES.seizure.steps[1].fields[0].options.map((o) => ({ name: pick(o.name), width: 38 })),
      { name: text('againstMean'), width: 58 }, { name: '', width: 24 }, // a gap between number and length
      { name: text('mean'), width: 44 }, { name: text('againstMean'), width: 58 }, { name: text('range'), width: RIGHT - LEFT - 428 },
    ];
    const range = (s) => (s.n ? `${length(s.min)}–${length(s.max)}` : '–');
    const cells = (row) => [
      monthName(row.start) + partly(row), String(row.count), String(row.big), String(row.small),
      row.partial ? '–' : against(row.count, count.mean), '', length(row.length.mean),
      against(row.length.mean, lengths.mean), range(row.length),
    ];
    table(columns, [
      ...months.map(cells),
      [fill('meanOf', full.length), decimal(count.mean), decimal(mean(full.map((r) => r.big))), decimal(mean(full.map((r) => r.small))), '', '', length(lengths.mean), '', range(lengths)],
    ], [months.length], [{ name: text('seizureNumber'), from: 1, to: 4 }, { name: text('seizureLength'), from: 6, to: 8 }]);
    paragraph(text('meanNote'), { size: SMALL });

    heading(text('variance'), 70);
    table([
      { name: '', width: 150, align: 'left' }, { name: text('mean'), width: 70 }, { name: text('deviation'), width: 100 },
      { name: text('range'), width: 95 }, { name: text('variation'), width: RIGHT - LEFT - 415 },
    ], [
      [text('perMonth'), decimal(count.mean), decimal(count.sd), count.n ? `${count.min}–${count.max}` : '–', percent(count.variation)],
      [text('lengthEach'), length(lengths.mean), length(lengths.sd), range(lengths), percent(lengths.variation)],
    ]);
    paragraph(text('varianceNote'), { size: SMALL });
  }

  // ---- Charts ----

  // Round steps for the scale. Lengths go in steps that make sense in minutes.
  function scaleFor(highest, isLength) {
    const steps = isLength ? [15, 30, 60, 120, 300, 600, 1200] : [1, 2, 5, 10, 20, 50, 100, 200, 500];
    const step = steps.find((s) => highest / s <= 5) ?? steps.at(-1);
    return { step, top: Math.max(step, Math.ceil(highest / step) * step) };
  }

  function axes({ x, top, width, height }, scale, format) {
    const yAt = (value) => top + height - (value / scale.top) * height;
    for (let value = 0; value <= scale.top; value += scale.step) {
      pdf.line(x, yAt(value), x + width, yAt(value), { width: value ? 0.2 : 0.8 });
      pdf.text(x - 4, yAt(value) + 2.5, format(value), { size: 7, align: 'right' });
    }
    return yAt;
  }

  function monthLabels(starts, xAt, slot, bottom) {
    const every = [1, 2, 3, 6, 12, 24, 60].find((n) => n * slot >= 22) ?? 120;
    let year;
    starts.forEach((start, i) => {
      const d = new Date(start);
      if ((d.getFullYear() * 12 + d.getMonth()) % every) return;
      pdf.text(xAt(i), bottom + 9, shortMonth(start), { size: 7, align: 'center' });
      if (year === d.getFullYear()) return;
      year = d.getFullYear();
      pdf.text(xAt(i), bottom + 17, String(new Date(start).getFullYear()), { size: 6, align: 'center' });
    });
  }

  function meanLine(area, value, yAt, format) {
    if (value == null) return;
    pdf.line(area.x, yAt(value), area.x + area.width, yAt(value), { width: 1, dash: 3 });
    pdf.text(area.x + area.width + 4, yAt(value) - 1, text('mean'), { size: 7 });
    pdf.text(area.x + area.width + 4, yAt(value) + 7, format(value), { size: 7, bold: true });
  }

  function barCharts() {
    const { rows } = stats;
    const slot = (RIGHT - LEFT - 60) / rows.length;
    const barWidth = Math.min(30, slot * 0.65);
    const chart = (title, values, average, isLength, drawBar) => {
      need(160);
      y += 14;
      pdf.text(LEFT, y, title, { bold: true });
      const area = { x: LEFT + 26, top: y + 16, width: RIGHT - LEFT - 60, height: 100 };
      const format = isLength ? length : String;
      const yAt = axes(area, scaleFor(Math.max(1, average ?? 0, ...values.map((v) => v ?? 0)), isLength), format);
      const xAt = (i) => area.x + slot * (i + 0.5);
      meanLine(area, average, yAt, isLength ? length : decimal); // first, so that bars and numbers stay readable
      const numbered = values.every((v) => v == null || textWidth(format(v), 7) < slot);
      rows.forEach((row, i) => {
        if (values[i] == null) return;
        drawBar(row, xAt(i) - barWidth / 2, yAt);
        if (numbered) pdf.text(xAt(i), yAt(values[i]) - 3, format(values[i]), { size: 7, align: 'center', clear: true });
      });
      monthLabels(rows.map((r) => r.start), xAt, slot, area.top + area.height);
      y = area.top + area.height + 20;
    };
    heading(text('charts'), 170);
    const [big, small] = TYPES.seizure.steps[1].fields[0].options.map((o) => pick(o.name));
    chart(text('perMonth'), rows.map((r) => r.count), stats.count.mean, false, (row, x, yAt) => {
      const part = (from, to, filled) => { if (to > from) pdf.box(x, yAt(to), barWidth, yAt(from) - yAt(to), { fill: filled, lineWidth: 0.8 }); };
      part(0, row.big, true);
      part(row.big, row.big + row.small, 'white');
      part(row.big + row.small, row.count, 'white');
      if (row.unknown) pdf.line(x, yAt(row.count), x + barWidth, yAt(row.big + row.small), { width: 0.8 });
    });
    let x = LEFT + 26;
    const legend = (name, filled, crossed) => {
      pdf.box(x, y - 1, 8, 7, { fill: filled, lineWidth: 0.8 });
      if (crossed) pdf.line(x, y - 1, x + 8, y + 6, { width: 0.8 });
      pdf.text(x + 12, y + 5, name, { size: SMALL });
      x += 26 + textWidth(name, SMALL);
    };
    legend(big, true);
    legend(small, false);
    if (rows.some((r) => r.unknown)) legend(text('notEntered'), false, true);
    y += 12;
    chart(text('meanLengthMonth'), rows.map((r) => r.length.mean), stats.length.mean, true, (row, left, yAt) =>
      pdf.box(left, yAt(row.length.mean), barWidth, yAt(0) - yAt(row.length.mean), { fill: true }));
    const cut = rows.filter((row) => row.partial);
    if (cut.length) paragraph(fill('partBars', cut.map((row) => monthName(row.start)).join(', ')), { size: SMALL });
  }

  function trends() {
    stats.trends.forEach((part, i) => {
      const { months } = part;
      const which = stats.trends.length > 1 && i === 0 ? fill('lastMonths', months.length) : text('wholePeriod');
      trend(part, `${text(stats.ahead ? 'trend' : 'trendOnly')}, ${which}`);
    });
    if (stats.trends.some((part) => part.count)) paragraph(text(stats.ahead ? 'trendNote' : 'trendOnlyNote'), { size: SMALL });
  }

  function trend({ months: full, count: countTrend, length: lengthTrend }, title) {
    heading(title, 215);
    if (!countTrend) return paragraph(fill('noTrend', TREND_MONTHS));
    paragraph(`${text('fullMonths')}: ${fill('fromTo', monthName(full[0].start), monthName(full.at(-1).start))}`);
    // The month after the full ones and the next get a forecast, unless they are over already.
    const ahead = stats.ahead ? [full.length, full.length + 1] : [];
    const starts = [...full.map((r) => r.start), ...ahead.map((_, i) => monthStart(full.at(-1).start, i + 1))];
    const chartWidth = (RIGHT - LEFT - 24) / 2;
    const top = y;
    const chart = (left, title, values, trend, isLength) => {
      pdf.text(left, top + 14, title, { bold: true });
      const area = { x: left + 26, top: top + 24, width: chartWidth - 26, height: 105 };
      if (!trend) return pdf.text(area.x, area.top + 14, fill('noTrend', TREND_MONTHS), { size: SMALL });
      const forecasts = ahead.map(trend.forecast);
      const yAt = axes(area, scaleFor(Math.max(1, ...values.filter((v) => v != null), ...forecasts.map((f) => f.high)), isLength), isLength ? length : String);
      const slot = area.width / starts.length;
      const xAt = (i) => area.x + slot * (i + 0.5);
      const lineAt = (i) => yAt(Math.max(0, trend.at(i)));
      pdf.line(xAt(0), lineAt(0), xAt(full.length - 1), lineAt(full.length - 1), { width: 1.2 });
      if (ahead.length) pdf.line(xAt(full.length - 1), lineAt(full.length - 1), xAt(ahead[1]), lineAt(ahead[1]), { width: 1.2, dash: 3 });
      const dot = Math.max(1, Math.min(2.6, slot * 0.4));
      values.forEach((value, i) => { if (value != null) pdf.circle(xAt(i), yAt(value), dot, { fill: true }); });
      forecasts.forEach((f, i) => {
        const x = xAt(ahead[i]);
        pdf.line(x, yAt(f.low), x, yAt(f.high), { width: 0.8 });
        for (const end of [f.low, f.high]) pdf.line(x - 3, yAt(end), x + 3, yAt(end), { width: 0.8 });
        pdf.box(x - dot - 0.4, yAt(f.value) - dot - 0.4, 2 * dot + 0.8, 2 * dot + 0.8, { fill: true });
      });
      monthLabels(starts, xAt, slot, area.top + area.height);
    };
    chart(LEFT, text('perMonth'), full.map((r) => r.count), countTrend, false);
    chart(LEFT + chartWidth + 24, text('meanLengthMonth'), full.map((r) => r.length.mean), lengthTrend, true);
    y = top + 152;
    const forecastCells = (trend, format) => ahead.map((i) => {
      const f = trend.forecast(i);
      return `${format(f.value)} (${format(f.low)}–${format(f.high)})`;
    });
    const whole = (value) => String(Math.round(value));
    const change = (s) => `${Math.round(s) ? (s < 0 ? '-' : '+') : ''}${length(Math.abs(s))}`;
    const row = (name, trend, format, slope) => (trend
      ? [name, text('directions')[trend.direction + 1], slope(trend.slope), ...forecastCells(trend, format)]
      : [name, '–', '–', ...ahead.map(() => '–')]);
    table([
      { name: '', width: 128, align: 'left' }, { name: text('trendShort'), width: 78, align: 'left' }, { name: text('change'), width: 86 },
      ...ahead.map((i) => ({ name: monthName(starts[i]), width: (RIGHT - LEFT - 292) / 2 })),
    ], [
      row(text('perMonth'), countTrend, whole, (s) => formatNumber(s, { maximumFractionDigits: 1, minimumFractionDigits: 1, signDisplay: 'always' })),
      row(text('meanLengthMonth'), lengthTrend, length, change),
    ]);
  }

  function link() {
    heading(text('link'), 170);
    const { link: points, correlation } = stats;
    if (!correlation) return paragraph(fill('noLink', LINK_WEEKS));
    const area = { x: LEFT + 26, top: y + 18, width: 210, height: 120 };
    pdf.text(LEFT, y + 9, text('linkAxisY'), { size: SMALL });
    const yAt = axes(area, scaleFor(Math.max(...points.map((p) => p[1])), true), length);
    const most = Math.max(...points.map((p) => p[0]));
    const every = Math.ceil(most / 10);
    const xAt = (value) => area.x + (value / (most + 0.5)) * area.width;
    for (let value = every; value <= most; value += every) pdf.text(xAt(value), area.top + area.height + 9, String(value), { size: 7, align: 'center' });
    pdf.text(area.x + area.width / 2, area.top + area.height + 20, text('linkAxisX'), { size: SMALL, align: 'center' });
    for (const [x, value] of points) pdf.circle(xAt(x), yAt(value), 2.6);
    const bottom = area.top + area.height + 24;
    const { r, low, high } = correlation;
    const clear = low > 0 || high < 0;
    const size = Math.abs(r) < 0.3 ? 0 : Math.abs(r) < 0.6 ? 1 : 2;
    const two = (value) => formatNumber(value, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    const beside = { x: LEFT + 262, width: RIGHT - LEFT - 262 };
    y += 12;
    paragraph(clear ? `${text('strengths')[size]}: ${text(r > 0 ? 'linkUp' : 'linkDown')}` : text('linkNone'), { ...beside, size: 10, bold: true });
    y += 4;
    paragraph(fill('linkNumbers', two(r), two(low), two(high), points.length), beside);
    y += 4;
    paragraph(text('linkNote'), { ...beside, size: SMALL });
    y = Math.max(y, bottom);
  }

  // ---- Events ----

  const wanted = entries
    .filter((e) => options[e.type] && e.at >= period.from && e.at < period.to && e.at <= now)
    .sort((a, b) => a.at - b.at);
  const words = (entry, kinds) => describe(entry).filter((part) => kinds.includes(part.kind)).map((part) => part.text);

  function list() {
    const columns = [[text('date'), 64], [text('time'), 34], [text('event'), 44], [text('details'), options.notes ? 142 : 336]];
    if (options.notes) columns.push([text('notes'), RIGHT - LEFT - 284]);
    const head = () => {
      y += 11;
      let x = LEFT;
      for (const [name, width] of columns) { pdf.text(x, y, name, { bold: true }); x += width; }
      y += 4;
      pdf.line(LEFT, y, RIGHT, y, { width: 1 });
    };
    const room = (height) => { if (y + height > BOTTOM) { newPage(); head(); } };
    heading(text('eventList'), 60);
    if (!wanted.length) return paragraph(text('noEvents'));
    head();
    let month;
    for (const entry of wanted.toReversed()) { // the newest first
      const cells = [
        formatDate(entry.at, { weekday: 'short', day: 'numeric', month: 'short' }), timeOf(entry), pick(TYPES[entry.type].name),
        entry.type === 'note' && !options.notes ? words(entry, ['note']).join('\n') : words(entry, ['one', 'check', 'duration']).join(', ') || (entry.type === 'note' ? '' : '–'),
        ...(options.notes ? [words(entry, ['note']).join('\n')] : []),
      ].map((cell, i) => wrap(cell, columns[i][1] - 6, 8.5));
      const lines = Math.max(...cells.map((c) => c.length));
      if (monthStart(entry.at) !== month) {
        month = monthStart(entry.at);
        room(20 + lines * 11 + 4);
        y += 16;
        pdf.text(LEFT, y, monthName(month), { size: 10, bold: true });
        y += 4;
        pdf.line(LEFT, y, RIGHT, y);
      } else if (lines < 40) room(lines * 11 + 4); // a longer note runs on over the page
      for (let i = 0; i < lines; i++) {
        room(12);
        y += 11;
        let x = LEFT;
        cells.forEach((cell, c) => { if (cell[i]) pdf.text(x, y, cell[i], { size: 8.5 }); x += columns[c][1]; });
      }
      y += 4;
      pdf.line(LEFT, y, RIGHT, y, { width: 0.25 });
    }
  }

  const initial = (option) => pick(option.name)[0];
  const states = TYPES.seizure.steps[1].fields[1].options;

  function calendarMonth(start) {
    newPage();
    const end = monthStart(start, 1);
    const own = wanted.filter((e) => e.at >= start && e.at < end);
    const cell = (RIGHT - LEFT) / 7;
    const before = (new Date(start).getDay() + 6) % 7; // weeks begin on Monday
    const days = Math.round((end - start) / 864e5);
    const weeks = Math.ceil((before + days) / 7);
    const height = Math.min(104, 560 / weeks);
    y += 8;
    const cut = start < period.from || (end > period.to && end <= now);
    pdf.text(LEFT, y, monthName(start) + (cut ? ` ${text('partly')}` : ''), { size: 16, bold: true });
    y += 18;
    for (let i = 0; i < 7; i++) pdf.text(LEFT + cell * (i + 0.5), y, formatDate(new Date(2024, 0, 1 + i), { weekday: 'short' }), { bold: true, align: 'center' });
    y += 5;
    for (let day = 1; day <= days; day++) {
      const slot = before + day - 1;
      const x = LEFT + (slot % 7) * cell;
      const top = y + Math.floor(slot / 7) * height;
      const today = own.filter((e) => new Date(e.at).getDate() === day);
      const seizures = today.filter((e) => e.type === 'seizure');
      const toilet = today.filter((e) => e.type === 'toilet');
      const separate = today.filter((e) => e.type === 'note').length;
      pdf.box(x, top, cell, height);
      pdf.text(x + 4, top + 11, String(day), { size: 9, bold: true });
      const fits = Math.floor((height - 14 - (toilet.length || separate ? 11 : 0)) / 9.5);
      const shown = seizures.length > fits ? seizures.slice(0, fits - 1) : seizures;
      shown.forEach((e, i) => {
        const line = top + 21 + i * 9.5;
        const { size, state, duration } = e.values;
        if (size) pdf.circle(x + 6.5, line - 2.6, 2.3, { fill: size === 'big' });
        pdf.text(x + 11, line, [timeOf(e), duration ? length(duration) : '–', state ? initial(states.find((o) => o.value === state)) : ''].join(' '), { size: SMALL });
      });
      if (shown.length < seizures.length) pdf.text(x + 11, top + 21 + shown.length * 9.5, fill('more', seizures.length - shown.length), { size: SMALL });
      if (toilet.length || separate) {
        const letters = text('toiletLetters');
        const counts = [
          toilet.filter((e) => e.values.method === 'toilet').length, toilet.filter((e) => e.values.method === 'catheter').length,
          toilet.filter((e) => e.values.stool).length, toilet.filter((e) => !e.values.method).length, separate,
        ];
        pdf.text(x + 4, top + height - 4, counts.map((c, i) => (c ? `${letters[i]} ${c}` : '')).filter(Boolean).join('  '), { size: 7 });
      }
    }
    y += weeks * height + 4;
    if (options.seizure) {
      const seizures = own.filter((e) => e.type === 'seizure');
      const lengths = seizures.map((e) => e.values.duration).filter((s) => s > 0);
      paragraph(fill('monthTotal', seizures.length, seizures.filter((e) => e.values.size === 'big').length, seizures.filter((e) => e.values.size === 'small').length, length(mean(lengths))), { bold: true });
      y += 11;
      const [big, small] = TYPES.seizure.steps[1].fields[0].options.map((o) => pick(o.name));
      pdf.circle(LEFT + 3, y - 2.6, 2.3, { fill: true });
      pdf.text(LEFT + 9, y, big, { size: SMALL });
      const next = LEFT + 18 + textWidth(big, SMALL);
      pdf.circle(next, y - 2.6, 2.3);
      pdf.text(next + 6, y, `${small}   ${fill('calendarKey', ...states.map((o) => `${initial(o)} = ${pick(o.name)}`))}`, { size: SMALL });
    }
    if (options.toilet) paragraph(text('toiletKey'), { size: SMALL });
    if (options.note) paragraph(text('noteKey'), { size: SMALL });
    const noted = own.filter((e) => options.notes || e.type === 'note').map((e) => [e, words(e, ['note'])]).filter(([, notes]) => notes.length);
    if (noted.length) {
      y += 6;
      paragraph(text('notes'), { bold: true, size: 9 });
      for (const [e, notes] of noted) paragraph(`${formatDate(e.at, { day: 'numeric', month: 'short' })} ${timeOf(e)}: ${notes.join(' / ')}`, { size: 8 });
    }
  }

  function calendar() {
    for (const { start } of stats.rows) calendarMonth(start);
  }

  newPage();
  personalData();
  if (stats.rows.length) {
    if (options.table) overview();
    if (options.charts) barCharts();
    if (options.trend) trends();
    if (options.link) link();
  }
  if (options.seizure || options.toilet || options.note) (options.layout === 'list' ? list : calendar)();

  for (let i = 0; i < pdf.pageCount; i++) {
    pdf.goToPage(i);
    pdf.text(RIGHT, HEIGHT - 28, fill('page', i + 1, pdf.pageCount), { size: SMALL, align: 'right' });
    pdf.text(LEFT, HEIGHT - 28, text('footer'), { size: SMALL });
  }
  return pdf.toBytes();
}
