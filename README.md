# react-native-simple-crs-map

A React Native package for non-geographic maps (floor plans, game maps, diagrams) inspired by Leaflet `CRS.Simple`.

## Features

- Pinch zoom + pan (mobile-first)
- Simple CRS coordinate model
- Image overlay base map
- Zones (polygon overlays)
- Markers
- Tap tooltips for zones and markers
- Drag markers
- Drag zone vertices
- `fitBounds` style camera positioning

## Install

```bash
npm install react-native-simple-crs-map react-native-gesture-handler react-native-reanimated react-native-svg
```

## Usage

```tsx
import React from "react";
import { View } from "react-native";
import { SimpleCRSMap, xy, type ZoneItem, type MarkerItem } from "react-native-simple-crs-map";

const zones: ZoneItem[] = [
  {
    id: "zone-a",
    points: [xy(40, 60), xy(200, 60), xy(210, 160), xy(50, 170)],
    tooltip: "Zone A",
  },
];

const markers: MarkerItem[] = [
  { id: "m1", point: xy(120, 100), tooltip: "Pump Room" },
  { id: "m2", point: xy(260, 220), tooltip: "Control Node" },
];

export default function App() {
  return (
    <View style={{ flex: 1 }}>
      <SimpleCRSMap
        imageUri="https://example.com/floorplan.png"
        mapBounds={{ minX: 0, minY: 0, maxX: 400, maxY: 300 }}
        minZoom={0.3}
        maxZoom={8}
        zones={zones}
        markers={markers}
      />
    </View>
  );
}
```

Image input options:
- `imageUri`: remote/local uri string
- `imageBase64`: raw base64 string (without data URI prefix)
- `imageSource`: full React Native `ImageSourcePropType`
- `loadingIndicator`: show/hide built-in activity indicator while image loads (default `true`)

## Interactive editing (create zones and markers)

```tsx
import React, { useState } from "react";
import { View, Button } from "react-native";
import { SimpleCRSMap, xy, type MarkerItem, type SimplePoint, type ZoneItem } from "react-native-simple-crs-map";

export default function Editor() {
  const [zones, setZones] = useState<ZoneItem[]>([]);
  const [markers, setMarkers] = useState<MarkerItem[]>([]);
  const [draftZone, setDraftZone] = useState<SimplePoint[]>([]);
  const [mode, setMode] = useState<"none" | "zone" | "marker">("none");

  const commitZone = () => {
    if (draftZone.length < 3) return;
    setZones((prev) => [...prev, { id: `z-${Date.now()}`, points: draftZone, tooltip: "New Zone" }]);
    setDraftZone([]);
    setMode("none");
  };

  return (
    <View style={{ flex: 1 }}>
      <SimpleCRSMap
        imageUri="https://example.com/floorplan.png"
        mapBounds={{ minX: 0, minY: 0, maxX: 400, maxY: 300 }}
        zones={zones}
        markers={markers}
        editable
        editMode={mode}
        draftZone={draftZone}
        onDraftZoneChange={setDraftZone}
        onMarkersChange={setMarkers}
      />
      <Button title="Add Zone Points" onPress={() => setMode("zone")} />
      <Button title="Add Marker" onPress={() => setMode("marker")} />
      <Button title="Finish Zone" onPress={commitZone} />
    </View>
  );
}
```

Editing rules:
- `editMode="zone"`: tap map to add vertices to `draftZone`.
- `editMode="marker"`: tap map to add marker.
- Drag marker to move it.
- Drag zone vertices to edit polygon geometry (`onZonesChange`).
- Persist `zones` and `markers` as JSON for API/storage.

## Camera helpers (`fitBounds` style)

```tsx
import { boundsFromPoints } from "react-native-simple-crs-map";

const allPoints = [...markers.map((m) => m.point), ...zones.flatMap((z) => z.points)];
const focusBounds = boundsFromPoints(allPoints);

<SimpleCRSMap
  imageUri="https://example.com/floorplan.png"
  mapBounds={{ minX: 0, minY: 0, maxX: 400, maxY: 300 }}
  fitBounds={focusBounds ?? undefined}
  fitBoundsPadding={{ top: 24, right: 24, bottom: 24, left: 24 }}
  initialCenter={xy(200, 150)}
  initialZoom={1}
/>
```

Notes:
- `fitBounds` works like Leaflet intent: computes a zoom and center so bounds fit viewport.
- `initialCenter` + `initialZoom` are applied when no `fitBounds` is provided.
- Pass `onZonesChange` to persist edited polygon vertices.

## CRS.Simple notes

- Treat coordinates as a flat grid, not latitude/longitude.
- `mapBounds` defines the coordinate extent of your image.
- Use helper `xy(x, y)` for readability.
- Similar to Leaflet's caveat: image pixel size can differ from map unit size.
