import type { SimpleBounds, SimplePoint } from "./types";
export declare function xy(x: number, y: number): SimplePoint;
export declare function yx(y: number, x: number): SimplePoint;
export declare function clampPoint(point: SimplePoint, bounds: SimpleBounds): SimplePoint;
export declare function boundsFromPoints(points: SimplePoint[]): SimpleBounds | null;
