// Finds out when a picture was taken, from the date that the camera or the screenshot wrote into the file.
// The picture is only read here, on this device. It is never sent or saved.
//
// The file's own date is not used: on an iPhone it is often the moment the picture was chosen.
// "Changed at" dates inside the picture are not used either, because an edit moves them.

const ascii = (bytes, from, count) => String.fromCharCode(...bytes.subarray(from, from + count));
const DATE = /^(\d{4})[:-](\d\d)[:-](\d\d)[ T](\d\d):(\d\d)(?::(\d\d))?(?:\.\d+)?\s*(Z|[+-]\d\d:\d\d)?/;

// With a time zone the moment is certain. Without one, the picture says what a clock beside it would have shown.
function toTime(words, zone) {
  const m = String(words ?? '').trim().match(DATE);
  if (!m) return null;
  const [year, month, day, hour, minute, second] = m.slice(1, 7).map((n) => Number(n ?? 0));
  if (year < 1990 || month < 1 || month > 12 || day < 1 || day > 31 || hour > 23 || minute > 59) return null;
  const offset = m[7] ?? (/^(Z|[+-]\d\d:\d\d)$/.test(zone ?? '') ? zone : null);
  if (!offset) return new Date(year, month - 1, day, hour, minute, second).getTime();
  const [h, min] = offset === 'Z' ? [0, 0] : [Number(offset.slice(1, 3)), Number(offset.slice(4))];
  return Date.UTC(year, month - 1, day, hour, minute, second) - (offset[0] === '-' ? -1 : 1) * (h * 60 + min) * 6e4;
}

// EXIF: a small TIFF file. Taken at (9003) and digitized at (9004), each with its time zone (9011 and 9012).
function fromExif(bytes) {
  const order = ascii(bytes, 0, 2);
  if (order !== 'II' && order !== 'MM') return null;
  const little = order === 'II';
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (view.getUint16(2, little) !== 42) return null;
  const readTags = (start) => {
    const tags = new Map();
    const count = view.getUint16(start, little);
    for (let i = 0; i < count; i++) {
      const at = start + 2 + i * 12;
      const type = view.getUint16(at + 2, little);
      const size = view.getUint32(at + 4, little);
      const value = view.getUint32(at + 8, little);
      if (type === 2 && size < 100) tags.set(view.getUint16(at, little), ascii(bytes, size > 4 ? value : at + 8, size).replace(/\0.*$/s, ''));
      if (type === 4) tags.set(view.getUint16(at, little), value);
    }
    return tags;
  };
  const details = readTags(view.getUint32(4, little)).get(0x8769);
  if (!details) return null;
  const tags = readTags(details);
  return toTime(tags.get(0x9003), tags.get(0x9011)) ?? toTime(tags.get(0x9004), tags.get(0x9012));
}

// XMP: text in XML, as an attribute or an element.
function fromXmp(xml) {
  for (const name of ['exif:DateTimeOriginal', 'photoshop:DateCreated', 'xmp:CreateDate']) {
    const time = toTime(xml.match(new RegExp(`${name}(?:\\s*=\\s*["']|[^>]*>\\s*)([^"'<]+)`))?.[1]);
    if (time != null) return time;
  }
  return null;
}

const utf8 = (bytes) => new TextDecoder().decode(bytes);
const XMP = 'http://ns.adobe.com/xap/1.0/\0';
const EXIF = 'Exif\0\0';

// The parts of a file that may hold a date, as functions that read it.
function* parts(bytes) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (view.getUint16(0) === 0xffd8) { // JPEG
    for (let at = 2; at + 4 < bytes.length && bytes[at] === 0xff && bytes[at + 1] !== 0xda;) {
      const end = at + 2 + view.getUint16(at + 2);
      const data = bytes.subarray(at + 4, end);
      if (bytes[at + 1] === 0xe1 && ascii(data, 0, EXIF.length) === EXIF) yield () => fromExif(data.subarray(EXIF.length));
      if (bytes[at + 1] === 0xe1 && ascii(data, 0, XMP.length) === XMP) yield () => fromXmp(utf8(data.subarray(XMP.length)));
      at = end;
    }
  } else if (ascii(bytes, 1, 3) === 'PNG') {
    for (let at = 8; at + 12 <= bytes.length;) {
      const size = view.getUint32(at);
      const name = ascii(bytes, at + 4, 4);
      const data = bytes.subarray(at + 8, at + 8 + size);
      if (name === 'eXIf') yield () => fromExif(data);
      if (name === 'iTXt' && ascii(data, 0, 17) === 'XML:com.adobe.xmp') yield () => fromXmp(utf8(data));
      at += size + 12;
    }
  } else if (ascii(bytes, 0, 4) === 'RIFF' && ascii(bytes, 8, 4) === 'WEBP') {
    for (let at = 12; at + 8 <= bytes.length;) {
      const size = view.getUint32(at + 4, true);
      const name = ascii(bytes, at, 4);
      const data = bytes.subarray(at + 8, at + 8 + size);
      if (name === 'EXIF') yield () => fromExif(ascii(data, 0, EXIF.length) === EXIF ? data.subarray(EXIF.length) : data);
      if (name === 'XMP ') yield () => fromXmp(utf8(data));
      at += 8 + size + (size % 2);
    }
  } else if (ascii(bytes, 4, 4) === 'ftyp') { // HEIC and AVIF. The EXIF part starts with its name, wherever it is.
    for (let at = bytes.indexOf(0x45); at >= 0; at = bytes.indexOf(0x45, at + 1)) {
      if (ascii(bytes, at, EXIF.length) === EXIF) yield () => fromExif(bytes.subarray(at + EXIF.length));
    }
  }
}

// Returns the time in milliseconds, or null if the picture does not say. A time in the future counts as none.
export function pictureTime(bytes, now = Date.now()) {
  try {
    for (const read of parts(bytes)) {
      let time = null;
      try {
        time = read();
      } catch {
        // This part is damaged. Another one may still have the date.
      }
      if (time != null && time <= now + 6e4) return time;
    }
  } catch {
    // Not a picture, or cut off.
  }
  return null;
}
