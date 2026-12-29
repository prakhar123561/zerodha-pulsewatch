import { indexAt } from './scrub';
import { pointTimeLabel } from './series';

describe('scrubbing position', () => {
  it('left edge is index 0 and right edge is the last index', () => {
    expect(indexAt(0, 300, 75)).toBe(0);
    expect(indexAt(300, 300, 75)).toBe(74);
  });

  it('middle of the chart maps to the middle point', () => {
    expect(indexAt(150, 300, 75)).toBe(37);
  });

  it('positions outside the chart are clamped', () => {
    expect(indexAt(-20, 300, 75)).toBe(0);
    expect(indexAt(999, 300, 75)).toBe(74);
  });

  it('too few points or zero width returns 0', () => {
    expect(indexAt(50, 300, 1)).toBe(0);
    expect(indexAt(50, 0, 75)).toBe(0);
  });
});

describe('scrub time labels', () => {
  const now = new Date(2026, 11, 29, 14, 35).getTime();

  it('1D: the last point is now, and each step back is 5 minutes', () => {
    expect(pointTimeLabel('1D', 74, 75, now)).toBe('14:35');
    expect(pointTimeLabel('1D', 73, 75, now)).toBe('14:30');
  });

  it('1W: each step back is 15 minutes, with the date', () => {
    expect(pointTimeLabel('1W', 124, 125, now)).toBe('29 Dec 14:35');
    expect(pointTimeLabel('1W', 123, 125, now)).toBe('29 Dec 14:20');
  });

  it('1M: each point is one day, shown as day and month', () => {
    expect(pointTimeLabel('1M', 21, 22, now)).toBe('29 Dec');
    expect(pointTimeLabel('1M', 20, 22, now)).toBe('28 Dec');
  });
});
