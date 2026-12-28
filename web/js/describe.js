// Puts the values of an entry into words, in the order of its steps. Empty values are left out.
import { TYPES } from './events.js';
import { text, pick, formatDuration } from './text.js';

export const allFields = (type) => TYPES[type].steps.flatMap((step) => step.fields.map((field) => ({ ...field, short: step.short })));

// Returns [{ kind, text }], where kind is the kind of field.
export function describe(entry) {
  const parts = [];
  for (const field of allFields(entry.type)) {
    const value = entry.values[field.id];
    if (value == null || value === '' || value === false) continue;
    const add = (words) => parts.push({ kind: field.kind, text: words });
    if (field.kind === 'one') {
      const option = field.options.find((o) => o.value === value);
      const name = option ? pick(option.name) : String(value); // an option that only a newer version of the app knows
      add(field.level ? `${pick(field.short)} ${field.numbered ? `${value} (${name})` : name}` : name);
    }
    if (field.kind === 'check') add(pick(field.name));
    if (field.kind === 'duration') add(`${formatDuration(value)} ${text('min')}`);
    if (field.kind === 'note') add(value);
  }
  return parts;
}
