// Invented entries for trying the reports out. They are made fresh each time and never saved.
// The same day always gives the same entries.
import { pick } from './text.js';

const MONTHS = 26;
const SEIZURE_NOTES = [
  ['Kurz nach dem Einschlafen', 'Shortly after falling asleep'],
  ['Danach sehr müde, zwei Stunden geschlafen', 'Very tired afterwards, slept for two hours'],
  ['Fieber seit dem Vorabend', 'Fever since the evening before'],
  ['Schlecht geschlafen in der Nacht davor', 'Slept badly the night before'],
  ['Beim Frühstück, Blick ging nach links', 'At breakfast, eyes turned to the left'],
];

const NOTES = [
  ['Neues Medikament begonnen', 'Started the new medication'],
  ['Erkältung, wenig gegessen', 'Has a cold, ate little'],
  ['Ausflug, sehr guter Tag', 'Day trip, a very good day'],
];

export function demoEntries(now) {
  let seed = 20250;
  const random = () => { // mulberry32
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const chance = (p) => random() < p;
  const wobble = () => random() + random() + random() - 1.5; // around 0
  const today = new Date(now);
  const day = new Date(today.getFullYear(), today.getMonth() - MONTHS, 1);
  const entries = [];
  const add = (type, hour, values) => {
    const at = new Date(day).setHours(Math.floor(hour), Math.floor(random() * 60));
    if (at <= now) entries.push({ id: `demo-${entries.length}`, type, at, values, example: true });
  };
  let load = 1; // some weeks are worse than others
  for (let i = 0; day <= today; i++, day.setDate(day.getDate() + 1)) {
    if (i % 7 === 0) load = Math.max(0.3, 1 + wobble() * 0.9);
    for (let hour = 0; hour < 24; hour++) {
      if (!chance((0.3 + i * 0.00025) * load / 24)) continue;
      const big = chance(0.35);
      const asleep = hour < 6 || hour > 20 || chance(0.15);
      const duration = Math.max(15, Math.round(((big ? 135 : 60) * (0.7 + 0.3 * load) * (1 + wobble() * 0.6)) / 5) * 5);
      add('seizure', hour, {
        size: big ? 'big' : 'small', state: asleep ? 'asleep' : 'awake', duration,
        ...(chance(0.25) && { note: pick(SEIZURE_NOTES[Math.floor(random() * SEIZURE_NOTES.length)]) }),
      });
    }
    for (const hour of [7, 12, 17, 21]) {
      if (chance(0.15)) continue;
      const values = { method: chance(0.6) ? 'catheter' : 'toilet' };
      if (chance(0.3)) values.diaper = true;
      if (chance(0.25)) values.urine = 1 + Math.floor(random() * 3);
      if (values.method === 'toilet' && chance(0.5)) values.stool = 1 + Math.floor(random() * 5);
      if (hour === 7) values.position = chance(0.3) ? 'wet' : 'dry';
      add('toilet', hour, values);
    }
    if (i % 19 === 5) add('note', 15, { note: pick(NOTES[Math.floor(i / 19) % NOTES.length]) });
  }
  return entries.sort((a, b) => b.at - a.at);
}
