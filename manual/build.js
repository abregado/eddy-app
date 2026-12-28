// Turns the two manuals into web pages for GitHub Pages.
//   node manual/build.js           a preview in manual/preview/, which git ignores
//   node manual/build.js publish   the real pages in web/manual/, which every push to main publishes
// It understands the Markdown the manuals use: headings, paragraphs, lists, tables, code blocks and pictures.
import fs from 'node:fs';
import path from 'node:path';

const HERE = import.meta.dirname;
const read = (name) => fs.readFileSync(path.join(HERE, name), 'utf8').replaceAll('\r\n', '\n');

export const LANGUAGES = {
  de: { source: 'anleitung.md', contents: 'Inhalt', demo: 'Demo', other: 'en', otherName: 'English', full: 'In voller Größe öffnen', copy: 'Kopieren', copied: 'Kopiert' },
  en: { source: 'manual.md', contents: 'Contents', demo: 'Demo', other: 'de', otherName: 'Deutsch', full: 'Open in full size', copy: 'Copy', copied: 'Copied' },
};

const escape = (text) => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');

// The same names for headings as on GitHub, so that links work in both places.
const slug = (text) => text.toLowerCase().replace(/[^\p{L}\p{N}\s_-]/gu, '').trim().replaceAll(' ', '-');

function picture(tag, words) {
  const [, src, width, alt] = tag.match(/^<img src="([^"]+)" width="(\d+)" alt="([^"]*)">$/) ?? [];
  if (!src) throw new Error(`Cannot read this picture: ${tag}`);
  const png = fs.readFileSync(path.join(HERE, src));
  const height = Math.round((width * png.readUInt32BE(20)) / png.readUInt32BE(16));
  return `<a class="picture" href="${src}" title="${words.full}"><img src="${src}" width="${width}" height="${height}" alt="${alt}" loading="lazy"></a>`;
}

function link(address) {
  for (const [name, { source }] of Object.entries(LANGUAGES)) if (address === source) return `${name}.html`;
  if (/^(https?:|#)/.test(address)) return escape(address);
  throw new Error(`This link would not work on the web page: ${address}`);
}

function inline(text, words) {
  const parts = /(<img [^>]*>)|`([^`]+)`|\*\*(.+?)\*\*|\[((?:[^\]`]|`[^`]*`)+)\]\(([^)]+)\)/g;
  let html = '';
  let end = 0;
  for (const m of text.matchAll(parts)) {
    html += escape(text.slice(end, m.index));
    end = m.index + m[0].length;
    if (m[1]) html += picture(m[1], words);
    else if (m[2]) html += `<code>${escape(m[2])}</code>`;
    else if (m[3]) html += `<strong>${inline(m[3], words)}</strong>`;
    else html += `<a href="${link(m[5])}">${inline(m[4], words)}</a>`;
  }
  return html + escape(text.slice(end));
}

const ITEM = /^(\d+\.|-) +/;
const STARTS = [/^#{1,6} /, /^```/, /^\|/, ITEM];

function blocks(lines, words) {
  const out = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) { i++; continue; }

    const heading = line.match(/^(#{1,6}) (.+)$/);
    if (heading) {
      const level = heading[1].length;
      out.push(`<h${level} id="${slug(heading[2])}">${inline(heading[2], words)}</h${level}>`);
      i++;
    } else if (line.startsWith('```')) {
      const from = ++i;
      while (i < lines.length && !lines[i].startsWith('```')) i++;
      if (i === lines.length) throw new Error('A code block is not closed');
      out.push(`<div class="code"><pre><code>${escape(lines.slice(from, i).join('\n'))}\n</code></pre></div>`);
      i++;
    } else if (line.startsWith('|')) {
      const rows = [];
      while (i < lines.length && lines[i].startsWith('|')) rows.push(lines[i++].trim().slice(1, -1).split('|').map((cell) => inline(cell.trim(), words)));
      const row = (cells, tag) => `<tr>${cells.map((cell) => `<${tag}>${cell}</${tag}>`).join('')}</tr>`;
      out.push(`<div class="table"><table>\n<thead>${row(rows[0], 'th')}</thead>\n<tbody>\n${rows.slice(2).map((cells) => row(cells, 'td')).join('\n')}\n</tbody>\n</table></div>`);
    } else if (ITEM.test(line)) {
      const numbered = !line.startsWith('-');
      const first = parseInt(line, 10);
      const items = [];
      while (i < lines.length && ITEM.test(lines[i]) && numbered === !lines[i].startsWith('-')) {
        const indent = lines[i].match(ITEM)[0].length;
        const item = [lines[i++].slice(indent)];
        // Everything that is indented below an item belongs to it.
        while (i < lines.length && (!lines[i].trim() || lines[i].startsWith(' '.repeat(indent)))) item.push(lines[i++].slice(indent));
        const parts = blocks(item, words);
        if (parts[0]?.startsWith('<p>')) parts[0] = parts[0].slice(3, -4);
        items.push(`<li>${parts.join('\n')}</li>`);
      }
      const tag = numbered ? 'ol' : 'ul';
      out.push(`<${tag}${numbered && first !== 1 ? ` start="${first}"` : ''}>\n${items.join('\n')}\n</${tag}>`);
    } else {
      if (/^\s/.test(line)) throw new Error(`Unexpected indent: ${line}`);
      const from = i++;
      while (i < lines.length && lines[i].trim() && !STARTS.some((start) => start.test(lines[i]))) i++;
      const text = lines.slice(from, i).join('\n');
      const html = inline(text, words);
      out.push(text.startsWith('<img ') ? `<div class="pictures">${html}</div>` : `<p>${html}</p>`);
    }
  }
  return out;
}

const head = (language, title, extra = '') => `<!DOCTYPE html>
<!-- Made by manual/build.js. Edit the files in manual/ instead. -->
<html lang="${language}">
<head>
<meta charset="utf-8">
<title>${title}</title>
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="robots" content="noindex">
<meta name="theme-color" content="#ffffff" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#000000" media="(prefers-color-scheme: dark)">
<meta name="format-detection" content="telephone=no">
<link rel="icon" href="icon.png">
<link rel="stylesheet" href="manual.css">
<script src="manual.js" defer></script>
${extra}</head>
`;

function page(language) {
  const words = LANGUAGES[language];
  const [title, languageLink, ...rest] = blocks(read(words.source).split('\n'), words);
  // The page has its own language switch, and shows the list of chapters beside the text on wide screens.
  const at = rest.findIndex((block) => block.startsWith('<ol>'));
  if (!title.startsWith('<h1') || !languageLink.includes(`href="${words.other}.html"`) || !rest[at]?.includes('href="#1-')) {
    throw new Error(`${words.source} should start with a title, a link to the other language and a list of chapters`);
  }
  const [chapters] = rest.splice(at, 1);
  const html = `${head(language, title.replace(/<[^>]+>/g, ''), `<link rel="alternate" hreflang="${words.other}" href="${words.other}.html">\n`)}<body data-copy="${words.copy}" data-copied="${words.copied}">
<header>
<a class="home" href="${language}.html"><img src="icon.png" width="32" height="32" alt="">Eddy</a>
<a class="to-contents" href="#contents">${words.contents}</a>
<a href="../">${words.demo}</a>
<a href="${words.other}.html" lang="${words.other}" hreflang="${words.other}">${words.otherName}</a>
</header>
<main>
<div class="intro">
${title}
${rest.slice(0, at).join('\n')}
</div>
<nav id="contents" aria-labelledby="contents-title">
<h2 id="contents-title">${words.contents}</h2>
${chapters}
</nav>
<article>
${rest.slice(at).join('\n')}
</article>
</main>
</body>
</html>
`;
  const ids = new Set([...html.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]));
  for (const [, id] of html.matchAll(/ href="#([^"]+)"/g)) if (!ids.has(id)) throw new Error(`${words.source}: nothing is called #${id}`);
  return html;
}

const choose = () => `${head('de', 'Eddy: Anleitung, Manual')}<body class="choose" data-choose>
<main>
<img src="icon.png" width="80" height="80" alt="">
<h1>Eddy</h1>
<a href="de.html">Deutsche Anleitung</a>
<a href="en.html" lang="en">English manual</a>
</main>
</body>
</html>
`;

// The name and content of every file of the web manual.
export function pages() {
  const files = new Map([['index.html', choose()]]);
  for (const language of Object.keys(LANGUAGES)) files.set(`${language}.html`, page(language));
  for (const name of ['manual.css', 'manual.js']) files.set(name, read(name));
  files.set('icon.png', fs.readFileSync(path.join(HERE, '../web/icons/icon-192.png')));
  const used = [...files.values()].join('').matchAll(/ src="(images\/[^"]+)"/g);
  for (const name of new Set([...used].map((m) => m[1]).sort())) files.set(name, fs.readFileSync(path.join(HERE, name)));
  return files;
}

// The publish workflow wants to find every file of web/ in sw.js. The manual is listed there, but not kept on the phone.
export function listInWorker(worker, names) {
  const block = /(\/\/ <manual>[^\n]*\n)[^]*?(\/\/ <\/manual>)/;
  if (!block.test(worker)) throw new Error('web/sw.js has lost its <manual> block');
  const newline = worker.includes('\r\n') ? '\r\n' : '\n';
  const list = names.map((name) => `// './manual/${name}'${newline}`).join('');
  return worker.replace(block, (all, start, end) => start + list + end);
}

export function build(publish) {
  const files = pages();
  if (publish) {
    const { version } = JSON.parse(fs.readFileSync(path.join(HERE, '../server/package.json'), 'utf8'));
    if (version.includes('-beta.')) throw new Error(`${version} is a test version. The public manual only changes with a release.`);
    checkVersion(version);
    const worker = path.join(HERE, '../web/sw.js');
    fs.writeFileSync(worker, listInWorker(fs.readFileSync(worker, 'utf8'), [...files.keys()]));
  }
  const target = path.join(HERE, publish ? '../web/manual' : 'preview');
  fs.rmSync(target, { recursive: true, force: true });
  for (const [name, content] of files) {
    fs.mkdirSync(path.dirname(path.join(target, name)), { recursive: true });
    fs.writeFileSync(path.join(target, name), content);
  }
  return path.normalize(target);
}

// The manuals tell people which version to install. It must be the one that is released.
export function checkVersion(version) {
  for (const { source } of Object.values(LANGUAGES)) {
    for (const [, found] of read(source).matchAll(/eddy-app:(\d+\.\d+\.\d+)/g)) {
      if (found !== version) throw new Error(`manual/${source} says version ${found}, but server/package.json says ${version}`);
    }
  }
}

if (import.meta.main) {
  const publish = process.argv[2] === 'publish';
  const target = build(publish);
  console.log(publish ? `The manual is in ${target}. The next push to main publishes it.` : `Preview: open ${path.join(target, 'index.html')}`);
}
