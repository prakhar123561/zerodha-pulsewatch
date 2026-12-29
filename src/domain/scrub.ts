import { clamp } from '../ticks/random';

// Maps an x position inside the chart to a point index.
// 0 is the left edge, count - 1 is the right edge.
export function indexAt(x: number, width: number, count: number): number {
  if (count < 2 || width <= 0) return 0;
  return clamp(Math.round((x / width) * (count - 1)), 0, count - 1);
}
