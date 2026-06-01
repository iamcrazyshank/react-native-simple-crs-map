export function xy(x, y) {
    return { x, y };
}
export function yx(y, x) {
    return { x, y };
}
export function clampPoint(point, bounds) {
    return {
        x: Math.max(bounds.minX, Math.min(bounds.maxX, point.x)),
        y: Math.max(bounds.minY, Math.min(bounds.maxY, point.y)),
    };
}
export function boundsFromPoints(points) {
    if (points.length === 0)
        return null;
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
