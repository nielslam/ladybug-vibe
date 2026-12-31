/** Kleine, pure hulpfuncties voor de gebruiksvriendelijkheid (rapportlijst, Test-tab). */

export type StatusTone = 'success' | 'error' | 'neutral';

/** Toon voor een statuswaarde uit de backend ("Success", "Error", "Null", leeg). */
export function statusTone(status: string | undefined | null): StatusTone {
  const value = (status ?? '').trim().toLowerCase();
  if (value === 'success') return 'success';
  if (value === '' || value === 'null') return 'neutral';
  return 'error';
}

/** Kort een lange waarde in het midden in: "Ladybug_backend-4.1…:-7fe1". Korte waarden blijven gelijk. */
export function middleTruncate(value: string | undefined | null, max = 32): string {
  const text = value ?? '';
  if (text.length <= max || max < 5) return text;
  const tail = Math.floor((max - 1) / 3);
  const head = max - 1 - tail;
  return `${text.slice(0, head)}…${text.slice(-tail)}`;
}

/** Parseert "2026-12-31 11:28:53(.123)" als lokale tijd; undefined als het geen tijdstempel is. */
export function parseTimestamp(value: string | undefined | null): Date | undefined {
  const match = /^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2}):(\d{2})(?:\.(\d{1,3}))?$/.exec((value ?? '').trim());
  if (!match) return undefined;
  const [, y, mo, d, h, mi, s, ms] = match;
  return new Date(+y, +mo - 1, +d, +h, +mi, +s, ms ? +ms.padEnd(3, '0') : 0);
}

/** "just now", "5 min ago", "3 h ago", "2 d ago"; toekomst telt als "just now". */
export function formatRelativeTime(date: Date, now: Date = new Date()): string {
  const seconds = Math.floor((now.getTime() - date.getTime()) / 1000);
  if (seconds < 45) return 'just now';
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  const days = Math.round(hours / 24);
  return `${days} d ago`;
}

/**
 * Snelzoeken: rijen waarvan een veld alle woorden van de zoekterm bevat (hoofdletterongevoelig).
 * Lege zoekterm geeft alle rijen terug.
 */
export function quickFilter<T>(rows: T[], query: string, fields: (row: T) => (string | undefined)[]): T[] {
  const terms = query.trim().toLowerCase().split(/\s+/).filter((t) => t.length > 0);
  if (terms.length === 0) return rows;
  return rows.filter((row) => {
    const haystack = fields(row)
      .map((f) => (f ?? '').toLowerCase())
      .join('\u0000');
    return terms.every((term) => haystack.includes(term));
  });
}

export interface RunSummary {
  total: number;
  passed: number;
  failed: number;
  notRun: number;
}

/** Samenvatting van de Test-tab: groen = geslaagd, andere kleur of fout = mislukt, geen resultaat = niet gedraaid. */
export function summarizeRuns(reports: { reranReport?: { color?: string } | null; error?: string | null }[]): RunSummary {
  const summary: RunSummary = { total: reports.length, passed: 0, failed: 0, notRun: 0 };
  for (const report of reports) {
    if (report.error) summary.failed++;
    else if (!report.reranReport) summary.notRun++;
    else if (report.reranReport.color === 'green') summary.passed++;
    else summary.failed++;
  }
  return summary;
}

/** Volgende rij-index bij j/k of pijltjes, begrensd op de lijst; -1 als er geen rijen zijn. */
export function moveIndex(current: number, delta: number, length: number): number {
  if (length <= 0) return -1;
  if (current < 0) return delta > 0 ? 0 : length - 1;
  return Math.min(length - 1, Math.max(0, current + delta));
}

/** Of een toetsaanslag voor een sneltoets mag worden gebruikt (niet tijdens typen in een veld of editor). */
export function isTypingTarget(target: EventTarget | null): boolean {
  const element = target as HTMLElement | null;
  if (!element || typeof element.closest !== 'function') return false;
  if (element.isContentEditable) return true;
  return element.closest('input, textarea, select, [contenteditable="true"], .monaco-editor, [role="combobox"], [role="listbox"]') !== null;
}

/** Leesbare betekenis van een checkpointtype ("Startpoint" → input van deze stap, enz.). */
export function describeCheckpointType(typeAsString: string | undefined | null): { label: string; tone: StatusTone | 'info' } {
  switch ((typeAsString ?? '').toLowerCase()) {
    case 'startpoint': {
      return { label: 'Input · start of step', tone: 'info' };
    }
    case 'endpoint': {
      return { label: 'Output · end of step', tone: 'success' };
    }
    case 'abortpoint': {
      return { label: 'Error · step aborted', tone: 'error' };
    }
    case 'inputpoint': {
      return { label: 'Input value', tone: 'info' };
    }
    case 'outputpoint': {
      return { label: 'Output value', tone: 'success' };
    }
    case 'infopoint': {
      return { label: 'Info', tone: 'neutral' };
    }
    default: {
      return { label: typeAsString ?? 'Checkpoint', tone: 'neutral' };
    }
  }
}

/**
 * Compacte tijd voor lijsten: "11:43:05" vandaag, anders "30 Dec 11:43". De backend geeft tijden zonder
 * tijdzone (servertijd), dus geen "x min geleden" dat er een uur naast kan zitten.
 */
export function formatCompactTime(date: Date, now: Date = new Date()): string {
  const pad = (n: number): string => String(n).padStart(2, '0');
  const time = `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
  if (date.toDateString() === now.toDateString()) return time;
  const month = date.toLocaleString('en', { month: 'short' });
  return `${date.getDate()} ${month} ${time.slice(0, 5)}`;
}
