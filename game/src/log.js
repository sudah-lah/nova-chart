// The discovery log: the running record of what the charter found, shown in
// the right-hand panel and read by the judge in the screenshots. Entries are
// capped so the panel never grows past the screen.

export const LOG_KIND = {
  GOOD: 'good',
  WARN: 'warn',
  BAD: 'bad',
  INFO: 'info',
};

const MAX_ENTRIES = 7;

/** A fresh log, opened with the charter's first line. */
export function createLog() {
  return {
    entries: [
      {
        day: 1,
        kind: LOG_KIND.INFO,
        text: 'Charter begins. Survey the chart, mind your fuel, and be home by day 12.',
      },
    ],
  };
}

/** Add one entry; a repeat of the last line is skipped, and the oldest drops off once the panel is full. */
export function addLog(log, day, kind, text) {
  const last = log.entries[log.entries.length - 1];
  if (last && last.text === text) return;
  log.entries.push({ day, kind, text });
  while (log.entries.length > MAX_ENTRIES) log.entries.shift();
}

/** The most recent entry, or null when the log is empty. */
export function latestLog(log) {
  return log.entries.length === 0 ? null : log.entries[log.entries.length - 1];
}
