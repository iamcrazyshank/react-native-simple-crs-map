import type { SimpleBounds, SimplePoint } from "./types";

export function xy(x: number, y: number): SimplePoint {
  return { x, y };
}

export function yx(y: number, x: number): SimplePoint {
  return { x, y };
}

export function clampPoint(point: SimplePoint, bounds: SimpleBounds): SimplePoint {
  return {
    x: Math.max(bounds.minX, Math.min(bounds.maxX, point.x)),
    y: Math.max(bounds.minY, Math.min(bounds.maxY, point.y)),
  };
}

export function boundsFromPoints(points: SimplePoint[]): SimpleBounds | null {
  if (points.length === 0) return null;
  let minX = points[0].x;
  let minY = points[0].y;
  let maxX = points[0].x;
  let maxY = points[0].y;
  for (const p of points) {
    minX = Math.min(minX, p.x);
    minY = Math.min(minY, p.y);
    maxX = Math.max(maxX, p.x);
    maxY = Math.max(maxY, p.y);
  }
  return { minX, minY, maxX, maxY };
}
