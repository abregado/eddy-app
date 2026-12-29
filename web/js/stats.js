// The numbers behind the report. Nothing here draws or knows about languages.

const DAY = 864e5;
const sum = (values) => values.reduce((a, b) => a + b, 0);
export const mean = (values) => (values.length ? sum(values) / values.length : null);

export function monthStart(time, offset = 0) {
  const d = new Date(time);
  return new Date(d.getFullYear(), d.getMonth() + offset, 1).getTime();
}
const dayStart = (time) => new Date(time).setHours(0, 0, 0, 0);
const nextDay = (time) => new Date(time).setHours(24, 0, 0, 0);

// A day as the date inputs write it: 2026-12-29
export const isoDay = (time) => {
  const d = new Date(time);
  return [String(d.getFullYear()).padStart(4, '0'), ...[d.getMonth() + 1, d.getDate()].map((n) => String(n).padStart(2, '0'))].join('-');
};

// From when until when. choice: { months } for that many full months and the current one,
// or { months: 0, from, to } with two days that both count. Without `to` it goes on until today.
export function periodOf({ months, from, to }, now) {
  if (months) return { from: monthStart(now, -months), to: nextDay(now) };
  const days = [from, to || isoDay(now)].map((day) => new Date(`${day}T00:00`).getTime()).sort((a, b) => a - b);
  return { from: days[0], to: Math.min(nextDay(days[1]), nextDay(now)) };
}

// Mean, sample standard deviation and variation (standard deviation divided by mean).
export function spread(values) {
  const average = mean(values);
  const sd = values.length > 1 ? Math.sqrt(sum(values.map((v) => (v - average) ** 2)) / (values.length - 1)) : null;
  return {
    n: values.length, mean: average, sd,
    variation: sd != null && average > 0 ? sd / average : null,
    min: values.length ? Math.min(...values) : null,
    max: values.length ? Math.max(...values) : null,
  };
}

// Two-sided 95 % limits of the t distribution for 1 to 30 degrees of freedom.
const T95 = [12.706, 4.303, 3.182, 2.776, 2.571, 2.447, 2.365, 2.306, 2.262, 2.228, 2.201, 2.179, 2.16, 2.145, 2.131, 2.12, 2.11, 2.101, 2.093, 2.086, 2.08, 2.074, 2.069, 2.064, 2.06, 2.056, 2.052, 2.048, 2.045, 2.042];
export const TREND_MONTHS = 4; // fewer points say nothing about a trend

// Least squares line through [x, y] points.
// direction is 1 or -1 only if the 95 % interval of the slope leaves out zero, otherwise 0.
export function fitLine(points) {
  const count = points.length;
  if (count < TREND_MONTHS) return null;
  const mx = mean(points.map(([x]) => x));
  const my = mean(points.map(([, y]) => y));
  const sxx = sum(points.map(([x]) => (x - mx) ** 2));
  const slope = sum(points.map(([x, y]) => (x - mx) * (y - my))) / sxx;
  const at = (x) => my + slope * (x - mx);
  const error = Math.sqrt(sum(points.map(([x, y]) => (y - at(x)) ** 2)) / (count - 2));
  const t = T95[Math.min(count - 2, T95.length) - 1];
  return {
    slope, at,
    direction: Math.abs(slope) > (t * error) / Math.sqrt(sxx) + 1e-9 ? Math.sign(slope) : 0,
    // The range in which a single new month falls 95 times out of 100, if the line goes on.
    forecast(x) {
      const reach = t * error * Math.sqrt(1 + 1 / count + (x - mx) ** 2 / sxx);
      return { value: Math.max(0, at(x)), low: Math.max(0, at(x) - reach), high: Math.max(0, at(x) + reach) };
    },
  };
}

export const LINK_WEEKS = 8;

// Pearson correlation of [x, y] points with its 95 % interval.
export function correlate(points) {
  const count = points.length;
  if (count < LINK_WEEKS) return null;
  const mx = mean(points.map(([x]) => x));
  const my = mean(points.map(([, y]) => y));
  const sxx = sum(points.map(([x]) => (x - mx) ** 2));
  const syy = sum(points.map(([, y]) => (y - my) ** 2));
  if (!sxx || !syy) return null;
  const r = sum(points.map(([x, y]) => (x - mx) * (y - my))) / Math.sqrt(sxx * syy);
  const z = Math.atanh(Math.max(-0.999999, Math.min(0.999999, r)));
  const reach = 1.96 / Math.sqrt(count - 3);
  return { r, low: Math.tanh(z - reach), high: Math.tanh(z + reach) };
}

const lengthsOf = (seizures) => seizures.map((e) => e.values.duration).filter((s) => s > 0);

function monthRow(seizures, start, partial) {
  const end = monthStart(start, 1);
  const own = seizures.filter((e) => e.at >= start && e.at < end);
  const lengths = lengthsOf(own);
  const big = own.filter((e) => e.values.size === 'big').length;
  const small = own.filter((e) => e.values.size === 'small').length;
  return { start, end, partial, big, small, unknown: own.length - big - small, count: own.length, length: spread(lengths) };
}

export const RECENT_MONTHS = 6;

// Everything the report and the statistics screen say about seizures from period.from until just before period.to.
// The mean number per month counts full months only: not the current one, not one that the period cuts off, and not
// the one in which the logging began, unless that was on the first day. The length counts every seizure of the period.
export function analyse(entries, period, now) {
  const first = entries.length ? Math.min(...entries.map((e) => e.at)) : now;
  const from = Math.max(period.from, dayStart(first));
  const { to } = period;
  const seizures = entries.filter((e) => e.type === 'seizure' && e.at >= from && e.at < to && e.at <= now);
  const rows = [];
  for (let start = monthStart(from); start < to && from < to; start = monthStart(start, 1)) {
    const end = monthStart(start, 1);
    rows.push(monthRow(seizures, start, start < from || end > to || end > now));
  }
  const full = rows.filter((row) => !row.partial);

  const weeks = Array.from({ length: Math.max(0, Math.floor(Math.round((to - from) / DAY) / 7)) }, () => []);
  for (const e of seizures) weeks[Math.floor(Math.round((dayStart(e.at) - from) / DAY) / 7)]?.push(e);
  // Only weeks with a seizure have a length to compare.
  const link = weeks.filter((week) => lengthsOf(week).length).map((week) => [week.length, mean(lengthsOf(week))]);

  const trendOf = (months) => ({
    months,
    count: fitLine(months.map((row, i) => [i, row.count])),
    length: fitLine(months.map((row, i) => [i, row.length.mean]).filter(([, y]) => y != null)),
  });
  // A period in several years also gets a look at its last months alone.
  const years = rows.length ? new Date(rows.at(-1).start).getFullYear() - new Date(rows[0].start).getFullYear() : 0;
  return {
    rows, full, seizures,
    count: spread(full.map((row) => row.count)),
    length: spread(lengthsOf(seizures)),
    trends: [...(years && full.length > RECENT_MONTHS ? [trendOf(full.slice(-RECENT_MONTHS))] : []), trendOf(full)],
    ahead: full.length > 0 && full.at(-1).end === monthStart(now), // only then is a forecast about the future
    link, correlation: correlate(link),
  };
}

// The hours of the day, for the statistics screen.
export function hoursOf(seizures) {
  const timed = seizures.filter((e) => !e.values.timeUnknown);
  const hours = Array(24).fill(0);
  for (const e of timed) hours[new Date(e.at).getHours()]++;
  return { hours, untimed: seizures.length - timed.length };
}
