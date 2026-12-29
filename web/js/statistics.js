// The statistics screen. The numbers come from stats.js, so they are the same as in the PDF report.
import { analyse, hoursOf } from './stats.js';
import { TYPES } from './events.js';
import { text, fill, pick, formatDate, formatDuration, formatNumber } from './text.js';

const WIDTH = 360;
const HEIGHT = 130;
const TOP = 16; // room for the number above the highest bar
const SIDE = 44; // room for the mean on the right
const LEAST = 14; // how narrow a month may get before the chart can be moved sideways
const length = (s) => (s == null ? '–' : formatDuration(Math.round(s)));
const decimal = (value) => (value == null ? '–' : formatNumber(value, { maximumFractionDigits: 1 }));
const monthName = (row) => formatDate(row.start, { month: 'long', year: 'numeric' }) + (row.partial ? ` ${text(row.end > Date.now() ? 'soFar' : 'partly')}` : '');
const sizes = () => TYPES.seizure.steps[1].fields[0].options.map((option) => pick(option.name));

// A bar with round corners at the top only.
const shape = (x, y, width, height, round) => {
  const r = round ? Math.min(4, height, width / 2) : 0;
  return `M${x} ${y + height}V${y + r}q0 ${-r} ${r} ${-r}h${width - 2 * r}q${r} 0 ${r} ${r}V${y + height}z`;
};

// bars: [{ parts: [[style, value]], label, year, cap, words }]. words are read out and shown when the bar is touched.
function chart(id, { title, hint, bars, average, legend = '' }) {
  const top = Math.max(1, average?.value ?? 0, ...bars.map((bar) => bar.parts.reduce((sum, [, value]) => sum + value, 0)));
  const slot = Math.max(LEAST, (WIDTH - SIDE) / bars.length);
  const right = slot * bars.length;
  const wide = right > WIDTH - SIDE + 1;
  const height = TOP + HEIGHT + (bars.some((bar) => bar.year) ? 33 : 20);
  const width = Math.min(24, slot * 0.7);
  const yAt = (value) => TOP + HEIGHT * (1 - value / top);
  const columns = bars.map((bar, i) => {
    const x = slot * (i + 0.5) - width / 2;
    let sum = 0;
    const filled = bar.parts.filter(([, value]) => value > 0);
    const marks = filled.map(([style, value], part) => {
      const y = yAt(sum + value);
      const height = Math.max(1, yAt(sum) - y - (part ? 2 : 0)); // a gap between the parts
      sum += value;
      return `<path class="${style}" d="${shape(x, y, width, height, part === filled.length - 1)}"/>`;
    }).join('');
    return `<g class="bar" data-words="${bar.words}" tabindex="0" role="img" aria-label="${bar.words}">
      <rect x="${slot * i}" y="0" width="${slot}" height="${height}" fill="transparent"/>${marks}
      ${String(bar.cap).length * 5.5 < slot ? `<text x="${slot * (i + 0.5)}" y="${yAt(sum) - 4}" text-anchor="middle">${bar.cap}</text>` : ''}
      ${bar.label ? `<text class="dim" x="${slot * (i + 0.5)}" y="${TOP + HEIGHT + 14}" text-anchor="middle">${bar.label}</text>` : ''}
      ${bar.year ? `<text class="dim" x="${slot * (i + 0.5)}" y="${TOP + HEIGHT + 28}" text-anchor="middle">${bar.year}</text>` : ''}</g>`;
  }).join('');
  const line = average?.value == null ? '' : `
    <path class="mean" d="M0 ${yAt(average.value)}H${right}"/>
    <text class="dim" x="${right + 5}" y="${yAt(average.value) - 1}">${text('mean')}</text><text x="${right + 5}" y="${yAt(average.value) + 11}">${average.words}</text>`;
  return `
  <section class="chart" id="${id}"><h2>${title}</h2>
    <p class="small readout" data-hint="${hint}" aria-live="polite">${hint}</p>
    <div class="plot"><svg viewBox="0 0 ${right + SIDE} ${height}" ${wide ? `style="width:${((right + SIDE) / WIDTH) * 100}%"` : ''}>${line}<path class="base" d="M0 ${TOP + HEIGHT + 0.5}H${right}"/>${columns}</svg></div>${legend}
  </section>`;
}

const table = (heads, rows) => `
  <details><summary>${text('asTable')}</summary><table><tr>${heads.map((head) => `<th>${head}</th>`).join('')}</tr>
  ${rows.map((row) => `<tr>${row.map((cell) => `<td>${cell}</td>`).join('')}</tr>`).join('')}</table></details>`;

export function statisticsHtml(entries, period, now) {
  const { rows, full, seizures, count, length: lengths } = analyse(entries, period, now);
  const { hours, untimed } = hoursOf(seizures);
  if (!seizures.length) return `<p>${text('noSeizures')}</p>`;
  const [big, small] = sizes();
  const unknown = rows.some((row) => row.unknown);
  const yearOf = (row) => new Date(row.start).getFullYear();
  const manyYears = yearOf(rows[0]) !== yearOf(rows.at(-1));
  // The year stands below its first month, unless the next one follows too closely.
  const label = (row, i) => ({
    label: formatDate(row.start, { month: 'narrow' }),
    year: manyYears && (i ? yearOf(row) !== yearOf(rows[i - 1]) : yearOf(rows[Math.min(2, rows.length - 1)]) === yearOf(row)) ? yearOf(row) : '',
  });
  const tile = (name, value) => `<div><span>${name}</span><b>${value}</b></div>`;
  const kinds = (row) => [`${big} ${row.big}`, `${small} ${row.small}`, ...(row.unknown ? [`${text('notEntered')} ${row.unknown}`] : [])].join(', ');
  const hour = (h) => fill('hours', h, h + 1);
  const quarters = [0, 6, 12, 18];
  return `
  <div class="tiles">${tile(text('perMonth'), decimal(count.mean))}${tile(text('meanLength'), length(lengths.mean))}</div>
  <p class="small">${text(full.length ? 'fullMonthsOnly' : 'noFullMonth')}</p>
  ${chart('months', {
    title: text('perMonth'), hint: text(rows.length * LEAST > WIDTH - SIDE ? 'slideChart' : 'touchBar'), average: { value: count.mean, words: decimal(count.mean) },
    bars: rows.map((row, i) => ({ parts: [['big', row.big], ['small', row.small], ['unknown', row.unknown]], ...label(row, i), cap: row.count, words: `${monthName(row)}: ${row.count} (${kinds(row)})` })),
    legend: `<p class="legend"><i class="big"></i>${big}<i class="small-size"></i>${small}${unknown ? `<i class="unknown"></i>${text('notEntered')}` : ''}</p>`,
  })}
  ${chart('lengths', {
    title: text('meanLengthMonth'), hint: text('minutesSeconds'), average: { value: lengths.mean, words: length(lengths.mean) },
    bars: rows.map((row, i) => ({ parts: [['big', row.length.mean ?? 0]], ...label(row, i), cap: row.length.n ? length(row.length.mean) : '', words: `${monthName(row)}: ${row.length.n ? `${length(row.length.mean)} (${length(row.length.min)}–${length(row.length.max)})` : '–'}` })),
  })}
  ${table([text('month'), text('number'), big, small, text('meanLength')], rows.map((row) => [monthName(row), row.count, row.big, row.small, length(row.length.mean)]))}
  ${chart('hours', {
    title: text('timeOfDay'), hint: `${text('hourHint')}${untimed ? ` ${fill('untimed', untimed)}` : ''}`,
    bars: hours.map((n, h) => ({ parts: [['big', n]], label: h % 3 ? '' : h, cap: n && n === Math.max(...hours) ? n : '', words: `${hour(h)}: ${n}` })),
  })}
  ${table([text('time'), text('number')], quarters.map((h) => [fill('hours', h, h + 6), hours.slice(h, h + 6).reduce((a, b) => a + b, 0)]))}`;
}

// Long charts begin with the newest months.
export function showNewest(app) {
  for (const plot of app.querySelectorAll('.plot')) plot.scrollLeft = plot.scrollWidth;
}

// Touching, pointing at or stepping to a bar shows what it says.
export function startCharts(app) {
  const show = (event) => {
    if (!event.target.closest) return;
    const bar = event.target.closest('.bar');
    for (const box of app.querySelectorAll('.chart')) {
      if (bar && !box.contains(bar)) continue;
      box.querySelector('.bar.on')?.classList.remove('on');
      const words = box.querySelector('.readout');
      const next = bar?.dataset.words ?? words.dataset.hint;
      if (words.textContent !== next) words.textContent = next;
    }
    bar?.classList.add('on');
  };
  for (const name of ['pointerover', 'click', 'focusin']) app.addEventListener(name, show);
}
