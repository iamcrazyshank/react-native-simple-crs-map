import type { ReactNode } from "react";
export type SimplePoint = {
    x: number;
    y: number;
};
export type SimpleBounds = {
    minX: number;
    minY: number;
    maxX: number;
    maxY: number;
};
export type MarkerItem = {
    id: string;
    point: SimplePoint;
    tooltip?: string;
    render?: (isActive: boolean) => ReactNode;
};
export type ZoneItem = {
    id: string;
    points: SimplePoint[];
    fill?: string;
    stroke?: string;
    strokeWidth?: number;
    tooltip?: string;
};
export type EditMode = "none" | "zone" | "marker";
export type FitBoundsPadding = {
    top?: number;
    right?: number;
    bottom?: number;
    left?: number;
};
