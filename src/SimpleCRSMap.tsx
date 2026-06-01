import React, { useEffect, useMemo, useState } from "react";
import { ActivityIndicator, Image, ImageSourcePropType, LayoutChangeEvent, Pressable, StyleSheet, Text, View } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, { runOnJS, useAnimatedStyle, useSharedValue } from "react-native-reanimated";
import Svg, { Polygon } from "react-native-svg";
import type { EditMode, FitBoundsPadding, MarkerItem, SimpleBounds, SimplePoint, ZoneItem } from "./types";

type Props = {
  imageUri?: string;
  imageBase64?: string;
  imageSource?: ImageSourcePropType;
  loadingIndicator?: boolean;
  mapBounds: SimpleBounds;
  minZoom?: number;
  maxZoom?: number;
  initialZoom?: number;
  initialCenter?: SimplePoint;
  fitBounds?: SimpleBounds;
  fitBoundsPadding?: FitBoundsPadding;
  markers?: MarkerItem[];
  zones?: ZoneItem[];
  editMode?: EditMode;
  editable?: boolean;
  draftZone?: SimplePoint[];
  onDraftZoneChange?: (points: SimplePoint[]) => void;
  onMarkersChange?: (markers: MarkerItem[]) => void;
  onZonesChange?: (zones: ZoneItem[]) => void;
  onPressMap?: (point: SimplePoint) => void;
  style?: object;
};

export function SimpleCRSMap(props: Props) {
  const {
    imageUri, imageBase64, imageSource, loadingIndicator = true, mapBounds, minZoom = 0.25, maxZoom = 6, initialZoom = 1, initialCenter, fitBounds, fitBoundsPadding,
    markers = [], zones = [], editMode = "none", editable = false, draftZone = [],
    onDraftZoneChange, onMarkersChange, onZonesChange, onPressMap, style,
  } = props;
  const scale = useSharedValue(initialZoom);
  const savedScale = useSharedValue(initialZoom);
  const translateX = useSharedValue(0);
  const translateY = useSharedValue(0);
  const startX = useSharedValue(0);
  const startY = useSharedValue(0);
  const [layout, setLayout] = useState({ width: 1, height: 1 });
  const [imageLoading, setImageLoading] = useState(false);
  const [activeTooltip, setActiveTooltip] = useState<{ text: string; x: number; y: number } | null>(null);

  const mapSize = useMemo(() => ({ width: mapBounds.maxX - mapBounds.minX, height: mapBounds.maxY - mapBounds.minY }), [mapBounds]);
  const toViewX = (x: number) => x - mapBounds.minX;
  const toViewY = (y: number) => y - mapBounds.minY;
  const toMapPoint = (vx: number, vy: number): SimplePoint => ({ x: vx + mapBounds.minX, y: vy + mapBounds.minY });
  const resolvedImageSource = imageSource ?? (imageBase64 ? { uri: `data:image/png;base64,${imageBase64}` } : imageUri ? { uri: imageUri } : undefined);

  const applyFit = (bounds: SimpleBounds, padding?: FitBoundsPadding) => {
    const pTop = padding?.top ?? 16;
    const pRight = padding?.right ?? 16;
    const pBottom = padding?.bottom ?? 16;
    const pLeft = padding?.left ?? 16;
    const innerW = Math.max(1, layout.width - pLeft - pRight);
    const innerH = Math.max(1, layout.height - pTop - pBottom);
    const bw = Math.max(1, bounds.maxX - bounds.minX);
    const bh = Math.max(1, bounds.maxY - bounds.minY);
    const nextScale = Math.max(minZoom, Math.min(maxZoom, Math.min(innerW / bw, innerH / bh)));
    const cx = (bounds.minX + bounds.maxX) / 2 - mapBounds.minX;
    const cy = (bounds.minY + bounds.maxY) / 2 - mapBounds.minY;
    scale.value = nextScale;
    savedScale.value = nextScale;
    translateX.value = layout.width / 2 - cx * nextScale;
    translateY.value = layout.height / 2 - cy * nextScale;
  };

  useEffect(() => {
    if (layout.width <= 1 || layout.height <= 1) return;
    if (fitBounds) {
      applyFit(fitBounds, fitBoundsPadding);
      return;
    }
    if (initialCenter) {
      const cx = toViewX(initialCenter.x);
      const cy = toViewY(initialCenter.y);
      scale.value = initialZoom;
      savedScale.value = initialZoom;
      translateX.value = layout.width / 2 - cx * initialZoom;
      translateY.value = layout.height / 2 - cy * initialZoom;
    }
  }, [layout.width, layout.height, fitBounds, fitBoundsPadding, initialCenter, initialZoom]);

  const pinch = Gesture.Pinch().onUpdate((e) => {
    scale.value = Math.max(minZoom, Math.min(maxZoom, savedScale.value * e.scale));
  }).onEnd(() => { savedScale.value = scale.value; });
  const pan = Gesture.Pan().onStart(() => {
    startX.value = translateX.value;
    startY.value = translateY.value;
  }).onUpdate((e) => {
    translateX.value = startX.value + e.translationX;
    translateY.value = startY.value + e.translationY;
  });
  const tap = Gesture.Tap().onEnd((e) => {
    const x = (e.x - translateX.value) / scale.value + mapBounds.minX;
    const y = (e.y - translateY.value) / scale.value + mapBounds.minY;
    if (editable && editMode === "zone" && onDraftZoneChange) return runOnJS(onDraftZoneChange)([...draftZone, { x, y }]);
    if (editable && editMode === "marker" && onMarkersChange) return runOnJS(onMarkersChange)([...markers, { id: `m-${Date.now()}`, point: { x, y } }]);
    if (onPressMap) runOnJS(onPressMap)({ x, y });
  });
  const composed = Gesture.Simultaneous(pinch, pan, tap);
  const animatedStyle = useAnimatedStyle(() => ({ transform: [{ translateX: translateX.value }, { translateY: translateY.value }, { scale: scale.value }] }));
  const onLayout = (e: LayoutChangeEvent) => setLayout(e.nativeEvent.layout);

  const dragMarkerGesture = (id: string) => Gesture.Pan().onUpdate((e) => {
    if (!onMarkersChange || !editable) return;
    const next = markers.map((m) => m.id === id ? { ...m, point: toMapPoint(toViewX(m.point.x) + e.translationX / scale.value, toViewY(m.point.y) + e.translationY / scale.value) } : m);
    runOnJS(onMarkersChange)(next);
  });

  const dragVertexGesture = (zoneId: string, index: number) => Gesture.Pan().onUpdate((e) => {
    if (!onZonesChange || !editable) return;
    const nextZones = zones.map((z) => {
      if (z.id !== zoneId) return z;
      const nextPoints = z.points.map((p, i) => i === index ? toMapPoint(toViewX(p.x) + e.translationX / scale.value, toViewY(p.y) + e.translationY / scale.value) : p);
      return { ...z, points: nextPoints };
    });
    runOnJS(onZonesChange)(nextZones);
  });

  return (
    <View style={[styles.root, style]} onLayout={onLayout}>
      <GestureDetector gesture={composed}>
        <Animated.View style={[styles.canvas, animatedStyle]}>
          {resolvedImageSource ? (
            <Image
              source={resolvedImageSource}
              style={{ width: mapSize.width, height: mapSize.height }}
              resizeMode="stretch"
              onLoadStart={() => setImageLoading(true)}
              onLoadEnd={() => setImageLoading(false)}
              onError={() => setImageLoading(false)}
            />
          ) : null}
          <Svg width={mapSize.width} height={mapSize.height} style={StyleSheet.absoluteFill}>
            {zones.map((zone) => (
              <Polygon key={zone.id} points={zone.points.map((p) => `${toViewX(p.x)},${toViewY(p.y)}`).join(" ")} fill={zone.fill ?? "rgba(59,130,246,0.25)"} stroke={zone.stroke ?? "#3B82F6"} strokeWidth={zone.strokeWidth ?? 2} />
            ))}
            {draftZone.length >= 1 ? <Polygon points={draftZone.map((p) => `${toViewX(p.x)},${toViewY(p.y)}`).join(" ")} fill="rgba(34,197,94,0.20)" stroke="#22c55e" strokeWidth={2} /> : null}
          </Svg>
          {markers.map((m) => (
            <GestureDetector key={m.id} gesture={dragMarkerGesture(m.id)}>
              <Pressable style={[styles.marker, { left: toViewX(m.point.x) - 8, top: toViewY(m.point.y) - 8 }]} onPress={() => m.tooltip && setActiveTooltip({ text: m.tooltip, x: toViewX(m.point.x), y: toViewY(m.point.y) })} />
            </GestureDetector>
          ))}
          {editable && zones.flatMap((z) => z.points.map((p, i) => (
            <GestureDetector key={`${z.id}-v-${i}`} gesture={dragVertexGesture(z.id, i)}>
              <View style={[styles.vertex, { left: toViewX(p.x) - 6, top: toViewY(p.y) - 6 }]} />
            </GestureDetector>
          )))}
        </Animated.View>
      </GestureDetector>
      {activeTooltip ? <View style={[styles.tooltip, { left: Math.min(layout.width - 180, Math.max(8, activeTooltip.x + 10)), top: Math.max(8, activeTooltip.y - 40) }]}><Text style={styles.tooltipText}>{activeTooltip.text}</Text></View> : null}
      {loadingIndicator && imageLoading ? (
        <View style={styles.loaderOverlay}>
          <ActivityIndicator size="large" color="#2563eb" />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { overflow: "hidden", width: "100%", height: "100%" },
  canvas: { position: "relative" },
  marker: { position: "absolute", width: 16, height: 16, borderRadius: 8, backgroundColor: "#ef4444", borderWidth: 2, borderColor: "#fff" },
  vertex: { position: "absolute", width: 12, height: 12, borderRadius: 6, backgroundColor: "#0f172a", borderWidth: 1, borderColor: "#fff" },
  tooltip: { position: "absolute", maxWidth: 180, paddingHorizontal: 10, paddingVertical: 6, backgroundColor: "rgba(17,24,39,0.92)", borderRadius: 6 },
  tooltipText: { color: "#fff", fontSize: 12 },
  loaderOverlay: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(255,255,255,0.25)" },
});
