// A small PDF writer: A4 pages with text, lines, boxes, circles, all black on white.
// It uses Helvetica, which every PDF reader has built in, so nothing needs to be loaded or embedded.
// All positions are in points (1/72 inch) from the top left corner. Text sits on y.

export const WIDTH = 595.28;
export const HEIGHT = 841.89;

// Letter widths of Helvetica for the characters 32 to 126, in 1/1000 of the font size.
const REGULAR = [278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584];
const BOLD = [278,333,474,556,556,889,722,238,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,333,333,584,584,584,611,975,722,722,722,722,667,611,778,722,278,556,722,611,833,722,778,667,778,722,667,611,722,667,944,667,667,611,333,278,333,584,556,333,556,611,556,611,556,333,611,611,278,278,556,278,889,611,611,611,611,389,556,333,611,556,778,556,556,500,389,280,389,584];
const OTHER = { 'ß': 611, '–': 556, '—': 1000, '…': 1000, '•': 350, '€': 556, '±': 584, '×': 584, '°': 400, '„': 333, '“': 333, '”': 333, '‚': 222, '‘': 222, '’': 222, '\u00a0': 278 };

// The characters that WinAnsi, the encoding of the built-in fonts, keeps at 128 to 159.
const EXTRA = { '€': 128, '‚': 130, 'ƒ': 131, '„': 132, '…': 133, '†': 134, '‡': 135, 'ˆ': 136, '‰': 137, 'Š': 138, '‹': 139, 'Œ': 140, 'Ž': 142, '‘': 145, '’': 146, '“': 147, '”': 148, '•': 149, '–': 150, '—': 151, '˜': 152, '™': 153, 'š': 154, '›': 155, 'œ': 156, 'ž': 158, 'Ÿ': 159 };

const plainLetter = (char) => ({ 'ł': 'l', 'Ł': 'L' })[char] ?? char.normalize('NFD')[0];
const known = (char) => {
  const code = char.codePointAt(0);
  return (code >= 32 && code <= 126) || (code >= 160 && code <= 255) || char in EXTRA;
};

// Keeps what the built-in font can show. Other letters lose their accent, and the rest, such as emoji, becomes "?".
function clean(value) {
  const tidy = String(value).normalize('NFC').replace(/[\u200d\ufe0e\ufe0f]/g, '').replace(/[\s\u202f]/g, (c) => (c === '\u00a0' ? c : ' ')).replace(/\u2212/g, '-');
  return Array.from(tidy, (char) => (known(char) ? char : known(plainLetter(char)) ? plainLetter(char) : '?')).join('');
}

export function textWidth(value, size, bold = false) {
  const table = bold ? BOLD : REGULAR;
  let sum = 0;
  for (const char of clean(value)) sum += OTHER[char] ?? table[plainLetter(char).charCodeAt(0) - 32] ?? 556;
  return (sum * size) / 1000;
}

// Breaks text into lines that fit. Line breaks in the text stay.
export function wrap(value, width, size, bold = false) {
  const lines = [];
  for (const paragraph of String(value).split(/\r?\n/)) {
    let line = '';
    for (let word of paragraph.split(/ +/)) {
      if (line && textWidth(`${line} ${word}`, size, bold) <= width) { line += ` ${word}`; continue; }
      if (line) lines.push(line);
      // A single word that is wider than the column is cut.
      while (textWidth(word, size, bold) > width) {
        let end = 1;
        while (textWidth(word.slice(0, end + 1), size, bold) <= width) end++;
        lines.push(word.slice(0, end));
        word = word.slice(end);
      }
      line = word;
    }
    lines.push(line);
  }
  return lines;
}

const n = (value) => Number(value.toFixed(2));
const literal = (value) => `(${Array.from(clean(value), (char) => String.fromCharCode(EXTRA[char] ?? char.charCodeAt(0))).join('').replace(/[\\()]/g, '\\$&')})`;

export function createPdf(title, language) {
  const pages = [];
  let page;
  const put = (command) => page.push(command);
  // fill: true for black, 'white' for white with a black edge, otherwise only the edge is drawn
  const paint = (shape, fill) => put(fill === 'white' ? `1 g ${shape} B 0 g` : `${shape} ${fill ? 'B' : 'S'}`);

  return {
    addPage() { pages.push(page = []); },
    get pageCount() { return pages.length; },
    goToPage(index) { page = pages[index]; },

    // clear: wipes the lines behind the text
    text(x, y, value, { size = 9, bold = false, align = 'left', clear = false } = {}) {
      const width = textWidth(value, size, bold);
      const shift = { left: 0, center: width / 2, right: width }[align];
      if (clear) put(`1 g ${n(x - shift - 1)} ${n(HEIGHT - y - 0.5)} ${n(width + 2)} ${n(size * 0.75 + 1)} re f 0 g`);
      put(`BT /${bold ? 'B' : 'R'} ${size} Tf ${n(x - shift)} ${n(HEIGHT - y)} Td ${literal(value)} Tj ET`);
    },
    // dash: length of the dashes and gaps, 0 for a full line
    line(x1, y1, x2, y2, { width = 0.5, dash = 0 } = {}) {
      put(`${width} w [${dash || ''}] 0 d ${n(x1)} ${n(HEIGHT - y1)} m ${n(x2)} ${n(HEIGHT - y2)} l S`);
    },
    box(x, y, width, height, { fill = false, lineWidth = 0.5 } = {}) {
      paint(`${lineWidth} w [] 0 d ${n(x)} ${n(HEIGHT - y - height)} ${n(width)} ${n(height)} re`, fill);
    },
    circle(x, y, radius, { fill = false, lineWidth = 0.7 } = {}) {
      const k = radius * 0.5523;
      const at = (dx, dy) => `${n(x + dx)} ${n(HEIGHT - y + dy)}`;
      paint(`${lineWidth} w [] 0 d ${at(radius, 0)} m ${at(radius, k)} ${at(k, radius)} ${at(0, radius)} c ${at(-k, radius)} ${at(-radius, k)} ${at(-radius, 0)} c ${at(-radius, -k)} ${at(-k, -radius)} ${at(0, -radius)} c ${at(k, -radius)} ${at(radius, -k)} ${at(radius, 0)} c`, fill);
    },

    toBytes() {
      const objects = [
        '<< /Type /Catalog /Pages 2 0 R /Lang ' + literal(language) + ' /ViewerPreferences << /DisplayDocTitle true >> >>',
        `<< /Type /Pages /Count ${pages.length} /Kids [${pages.map((_, i) => `${6 + i * 2} 0 R`).join(' ')}] >>`,
        '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>',
        '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>',
        `<< /Title ${literal(title)} >>`,
      ];
      pages.forEach((commands, i) => {
        const content = commands.join('\n');
        objects.push(
          `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${WIDTH} ${HEIGHT}] /Resources << /Font << /R 3 0 R /B 4 0 R >> >> /Contents ${7 + i * 2} 0 R >>`,
          `<< /Length ${content.length} >>\nstream\n${content}\nendstream`);
      });
      let file = '%PDF-1.4\n%\u00e2\u00e3\u00cf\u00d3\n';
      const offsets = objects.map((object, i) => {
        const offset = file.length;
        file += `${i + 1} 0 obj\n${object}\nendobj\n`;
        return offset;
      });
      const table = file.length;
      file += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${offsets.map((o) => `${String(o).padStart(10, '0')} 00000 n \n`).join('')}`;
      file += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R /Info 5 0 R >>\nstartxref\n${table}\n%%EOF\n`;
      return Uint8Array.from(file, (char) => char.charCodeAt(0)); // every character is one byte here
    },
  };
}
