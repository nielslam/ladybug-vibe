import {
  formatCompactTime,
  describeCheckpointType,
  formatRelativeTime,
  isTypingTarget,
  middleTruncate,
  moveIndex,
  parseTimestamp,
  quickFilter,
  statusTone,
  summarizeRuns,
} from './ux-util';

describe('ux-util', () => {
  it('statusTone', () => {
    expect(statusTone('Success')).toBe('success');
    expect(statusTone('success ')).toBe('success');
    expect(statusTone('Error')).toBe('error');
    expect(statusTone('Null')).toBe('neutral');
    expect(statusTone('')).toBe('neutral');
    expect(statusTone(undefined)).toBe('neutral');
  });

  it('middleTruncate', () => {
    expect(middleTruncate('kort')).toBe('kort');
    const long = 'Ladybug_backend-4.1-20261005.165608--155361c5:1a2cba39056:-7fe1';
    const short = middleTruncate(long, 32);
    expect(short.length).toBe(32);
    expect(short.startsWith('Ladybug_backend')).toBeTrue();
    expect(short.endsWith('-7fe1')).toBeTrue();
    expect(short).toContain('…');
    expect(middleTruncate(null)).toBe('');
  });

  it('parseTimestamp', () => {
    const date = parseTimestamp('2026-12-31 11:28:53.120');
    expect(date?.getFullYear()).toBe(2026);
    expect(date?.getMonth()).toBe(11);
    expect(date?.getHours()).toBe(11);
    expect(date?.getMilliseconds()).toBe(120);
    expect(parseTimestamp('2026-12-31 11:28:53')?.getSeconds()).toBe(53);
    expect(parseTimestamp('Pipeline x')).toBeUndefined();
    expect(parseTimestamp(undefined)).toBeUndefined();
  });

  it('formatRelativeTime', () => {
    const now = new Date(2026, 11, 31, 12, 0, 0);
    const ago = (s: number): Date => new Date(now.getTime() - s * 1000);
    expect(formatRelativeTime(ago(10), now)).toBe('just now');
    expect(formatRelativeTime(ago(-60), now)).toBe('just now');
    expect(formatRelativeTime(ago(5 * 60), now)).toBe('5 min ago');
    expect(formatRelativeTime(ago(3 * 3600), now)).toBe('3 h ago');
    expect(formatRelativeTime(ago(2 * 86_400), now)).toBe('2 d ago');
  });

  it('quickFilter', () => {
    const rows = [
      { name: 'Pipeline MessagesDemo/OrderProcessor', cid: 'Test a Pipeline 9' },
      { name: 'Pipeline SchedulerDemo/ScheduledPing', cid: 'FFMSG-SCHEDULER-1' },
    ];
    const fields = (r: { name: string; cid: string }): string[] => [r.name, r.cid];
    expect(quickFilter(rows, '', fields).length).toBe(2);
    expect(quickFilter(rows, 'order', fields)).toEqual([rows[0]]);
    expect(quickFilter(rows, 'scheduler ffmsg', fields)).toEqual([rows[1]]);
    expect(quickFilter(rows, 'pipeline nope', fields)).toEqual([]);
  });

  it('summarizeRuns', () => {
    expect(
      summarizeRuns([
        { reranReport: { color: 'green' } },
        { reranReport: { color: 'red' } },
        { reranReport: null },
        { error: 'boom' },
      ]),
    ).toEqual({ total: 4, passed: 1, failed: 2, notRun: 1 });
  });

  it('moveIndex', () => {
    expect(moveIndex(-1, 1, 3)).toBe(0);
    expect(moveIndex(-1, -1, 3)).toBe(2);
    expect(moveIndex(2, 1, 3)).toBe(2);
    expect(moveIndex(0, -1, 3)).toBe(0);
    expect(moveIndex(1, 1, 3)).toBe(2);
    expect(moveIndex(0, 1, 0)).toBe(-1);
  });

  it('isTypingTarget', () => {
    const input = document.createElement('input');
    const div = document.createElement('div');
    expect(isTypingTarget(input)).toBeTrue();
    expect(isTypingTarget(div)).toBeFalse();
    expect(isTypingTarget(null)).toBeFalse();
  });

  it('describeCheckpointType', () => {
    expect(describeCheckpointType('Startpoint')).toEqual({ label: 'Input · start of step', tone: 'info' });
    expect(describeCheckpointType('Abortpoint').tone).toBe('error');
    expect(describeCheckpointType('Weird').label).toBe('Weird');
    expect(describeCheckpointType(null).label).toBe('Checkpoint');
  });

  it('formatCompactTime', () => {
    const now = new Date(2026, 11, 31, 12, 0, 0);
    expect(formatCompactTime(new Date(2026, 11, 31, 9, 5, 7), now)).toBe('09:05:07');
    expect(formatCompactTime(new Date(2026, 11, 30, 9, 5, 7), now)).toBe('30 Dec 09:05');
  });
});
