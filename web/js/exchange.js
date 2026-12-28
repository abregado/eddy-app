// The screen for the spreadsheet: export, import with a preview, and taking an import back.
import { text, fill, pick, escape, formatDate, formatTime } from './text.js';
import { describe } from './describe.js';
import { TYPES } from './events.js';
import { icon } from './icons.js';
import { compare, fitsSheet } from './sheet.js';

const SHOWN = 100;
const day = (time) => formatDate(time, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
const card = (title, body) => `<section class="card"><h2>${title}</h2>${body}</section>`;
const box = (key, on, name) => `<button class="opt" role="checkbox" data-sheet="${key}" aria-checked="${on}"><span>${name}</span><span class="box"></span></button>`;

// read: what sheet.js found in the file. options: { noTime, similar, deleted }, which groups to take as well.
export function plan(read, all, options) {
  const groups = compare(read.entries, all);
  const timed = groups.fresh.filter((item) => !item.noTime);
  const untimed = groups.fresh.filter((item) => item.noTime);
  const chosen = [
    ...timed, ...(options.noTime ? untimed : []), ...(options.similar ? groups.similar : []), ...(options.deleted ? groups.deleted : []),
  ].sort((a, b) => a.entry.at - b.entry.at);
  return { ...groups, untimed, chosen };
}

// The imports whose entries are still there, newest first.
function imports(entries) {
  const groups = new Map();
  for (const entry of entries) if (entry.import) groups.set(entry.import, (groups.get(entry.import) ?? 0) + 1);
  return [...groups].sort(([a], [b]) => b - a);
}

export function startHtml(entries, error, buttons) {
  const count = entries.filter(fitsSheet).length;
  return `
  <div class="top"><h1>${text('sheet')}</h1></div>
  <main>
    ${card(text('importTitle'), `
      <p>${text('importText')}</p>
      <ol>${text('importSteps').map((step) => `<li>${step}</li>`).join('')}</ol>
      ${error ? `<p class="warn" role="alert">${text('sheetErrors')[error]}</p>` : ''}
      <button class="main" data-action="chooseSheet">${text('chooseFile')}</button>`)}
    ${imports(entries).map(([time, n]) => card(fill('importOf', `${day(time)}, ${formatTime(time)}`), `
      <p>${fill('entryCount', n)}</p><button class="plain" data-unimport="${time}">${text('unimport')}</button>`)).join('')}
    ${card(text('exportTitle'), `
      <p>${count ? text('exportText') : text('exportNone')}</p>
      ${count ? `<div class="pair">${buttons}</div>` : ''}`)}
  </main>
  <div class="foot"><button class="back" data-action="config">${text('back')}</button></div>`;
}

export function previewHtml(read, all, options) {
  const { chosen, untimed, similar, deleted, known } = plan(read, all, options);
  const seizures = chosen.filter((item) => item.entry.type === 'seizure').length;
  const dates = chosen.map((item) => item.entry.at);
  const unclear = chosen.filter((item) => item.unclear).length;
  const reasons = text('rowProblems');
  const rows = chosen.slice(0, SHOWN).map(({ entry, noTime }) => `
    <li class="${entry.type}">${icon(TYPES[entry.type].icon)}<span><b>${pick(TYPES[entry.type].name)}, ${day(entry.at)}${noTime ? '' : ` ${formatTime(entry.at)}`}</b>
      <span>${escape(describe(entry).map((part) => part.text).join(', ') || '–')}</span></span></li>`).join('');
  return `
  <div class="top"><h1>${text('preview')}</h1><p class="small">${text('previewHint')}</p></div>
  <main>
    <section class="card"><h2>${fill('newCount', chosen.length)}</h2>
      ${chosen.length ? `<p>${fill('newKinds', seizures, chosen.length - seizures)}<br>${day(dates[0])} – ${day(dates.at(-1))}</p>` : `<p>${text('nothingNew')}</p>`}
      ${known.length ? `<p>${fill('knownCount', known.length)}</p>` : ''}
      ${unclear ? `<p>${fill('unclearCount', unclear)}</p>` : ''}
    </section>
    ${read.unsureOrder ? `<p class="warn">${text('unsureOrder')}</p>` : ''}
    ${untimed.length ? box('noTime', options.noTime, `${fill('takeNoTime', untimed.length)}<small>${text('takeNoTimeHint')}</small>`) : ''}
    ${similar.length ? box('similar', options.similar, `${fill('takeSimilar', similar.length)}<small>${text('takeSimilarHint')}</small>`) : ''}
    ${deleted.length ? box('deleted', options.deleted, `${fill('takeDeleted', deleted.length)}<small>${text('takeDeletedHint')}</small>`) : ''}
    ${read.problems.length ? card(fill('problemCount', read.problems.length), `
      <p>${text('problemHint')}</p><ul class="problems">${read.problems.slice(0, SHOWN).map((p) => `<li><b>${fill('row', p.line)}: ${reasons[p.reason]}</b><span>${escape(p.raw)}</span></li>`).join('')}</ul>
      ${read.problems.length > SHOWN ? `<p>${fill('more', read.problems.length - SHOWN)}</p>` : ''}`) : ''}
    ${rows ? `<h2>${text('willImport')}</h2><ul class="log still">${rows}</ul>${chosen.length > SHOWN ? `<p>${fill('more', chosen.length - SHOWN)}</p>` : ''}` : ''}
  </main>
  <div class="foot"><button class="back" data-action="sheet">${text('cancel')}</button><button class="next" data-action="importSheet" ${chosen.length ? '' : 'disabled'}>${fill('importNow', chosen.length)}</button></div>`;
}
