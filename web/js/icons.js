// Line icons on a 48 x 48 grid. They take the colour of the text around them.
const DROP = 'M24 5c7 10 13 16 13 24a13 13 0 0 1-26 0c0-8 6-14 13-24z';
const BED = '<path d="M5 18v26M5 37h38v7M43 37v-4a6 6 0 0 0-6-6H20v10"/><circle cx="12.5" cy="30" r="3.5"/>';
const drop = (x, y, scale, filled = true) =>
  `<path transform="translate(${x} ${y}) scale(${scale})" stroke-width="${3 / scale}" ${filled ? 'fill="currentColor"' : ''} d="${DROP}"/>`;
const ball = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="currentColor"/>`;

const ICONS = {
  big: '<path d="M2 25h7l5-20 8 39 7-32 4 13h13"/>',
  small: '<path d="M2 25h13l3-6 5 12 4-9 2 3h17"/>',
  awake: '<path d="M4 24s7-13 20-13 20 13 20 13-7 13-20 13S4 24 4 24z"/><circle cx="24" cy="24" r="6" fill="currentColor"/>',
  sleep: '<path d="M4 23s7 10 20 10 20-10 20-10M9 29l-4 5M18 33l-2 6M30 33l2 6M39 29l4 5M29 6h9l-9 11h9"/>',
  toilet: '<path d="M9 5h10v18H9zM9 23h32c0 9-6 14-14 14H17c-5 0-8-6-8-14zM18 37l-2 7h16l-2-7"/>',
  catheter: '<path d="M12 18h24v21a4 4 0 0 1-4 4H16a4 4 0 0 1-4-4zM24 18v-4c0-7 13-2 13-10M12 30h24M30 24h6M30 36h6"/>',
  diaper: '<path d="M5 11h38v10c-8 0-13 7-13 16H18c0-9-5-16-13-16zM5 16h7M36 16h7"/>',
  stand: '<circle cx="24" cy="8" r="4.5"/><path d="M24 14v16l-6 14M24 30l6 14M13 25l11-8 11 8"/>',
  dry: BED + drop(22, 1, 0.42, false) + '<path d="M23 21L41 4"/>',
  wet: BED + drop(14, 4, 0.38) + drop(28, 2, 0.42),
  urine1: drop(8, 8, 0.68),
  urine2: drop(0, 10, 0.55) + drop(21, 10, 0.55),
  urine3: drop(10, 0, 0.5) + drop(0, 22, 0.5) + drop(22, 22, 0.5),
  // Consistency, from separate hard lumps to a puddle.
  stool1: ball(12, 33, 6) + ball(28, 36, 5) + ball(39, 28, 4.5) + ball(22, 19, 5.5) + ball(34, 14, 4),
  stool2: '<path fill="currentColor" d="M8 31c-5-5-1-12 5-11 1-6 8-7 11-3 3-5 10-4 11 1 7-1 11 6 7 11 1 6-6 9-10 6-3 4-9 4-11 0-4 4-13 2-13-4z"/>',
  stool3: '<path fill="currentColor" d="M7 33c-4-5 0-10 6-11 9-1 14-3 20-7 6-3 12 3 9 9-5 9-15 14-26 14-4 0-7-2-9-5z"/>',
  stool4: '<path fill="currentColor" d="M13 41h22c7 0 8-10 1-11 3-5-1-9-5-9 1-6-4-9-9-13 1 6-5 7-6 13-5 0-8 5-5 9-6 1-5 11 2 11z"/>',
  stool5: '<path fill="currentColor" d="M4 37c0-5 9-5 13-7s12-3 16 0 11 2 11 7-9 6-20 6S4 42 4 37z"/>' + drop(3, 5, 0.38) + drop(20, 1, 0.45),
  note: '<path d="M8 7h32v24L30 41H8zM40 31H30v10M15 17h18M15 25h11"/>',
  picture: '<path d="M27 9H6v32h34V24M6 35l10-11 8 8 5-5 11 10M38 4v14M31 11h14"/><circle cx="16" cy="17" r="2.5" fill="currentColor"/>',
  search: '<circle cx="20" cy="20" r="13"/><path d="M30 30l12 12"/>',
  chart: '<path d="M5 42h38M11 42V28h6v14M22 42V10h6v32M33 42V20h6v22"/>',
  report: '<path d="M11 4h18l9 9v31H11zM28 5v10h10M18 24h13M18 32h13"/>',
  list: '<path d="M17 12h25M17 24h25M17 36h25M6 12h3M6 24h3M6 36h3"/>',
  calendar: '<path d="M6 10h36v32H6zM6 19h36M15 5v9M33 5v9M18 19v23M30 19v23M6 30h36"/>',
  config: '<circle cx="24" cy="24" r="12.5"/><circle cx="24" cy="24" r="4.5"/><path stroke-width="6" stroke-linecap="butt" d="M36.0 24.0L43.0 24.0M32.5 32.5L37.4 37.4M24.0 36.0L24.0 43.0M15.5 32.5L10.6 37.4M12.0 24.0L5.0 24.0M15.5 15.5L10.6 10.6M24.0 12.0L24.0 5.0M32.5 15.5L37.4 10.6"/>',
  cloud: '<path d="M14 38a10 10 0 0 1-1-20 13 13 0 0 1 25 3 8.5 8.5 0 0 1-1 17zM18 28l5 5 9-10"/>',
  cloudOff: '<path d="M14 38a10 10 0 0 1-1-20 13 13 0 0 1 25 3 8.5 8.5 0 0 1-1 17zM24 22v7"/><circle cx="24" cy="33.5" r="1" fill="currentColor"/>',
  bin: '<path d="M8 13h32M19 13V7h10v6M12 13l2 29h20l2-29M20 21v13M28 21v13"/>',
};

export const icon = (name) => `<svg class="i" viewBox="0 0 48 48" aria-hidden="true">${ICONS[name]}</svg>`;
