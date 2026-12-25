import {
  Map,
  Camera,
  type StyleSpecification,
} from "@maplibre/maplibre-react-native";
import { feature } from "topojson-client";
import type { Topology, GeometryCollection } from "topojson-specification";
import type { Place } from "./store.ts";
import colors from "../../../docs/05-design/design-tokens.json";
const c = colors.color.light;
import atlas from "world-atlas/countries-110m.json";
const topology = atlas as unknown as Topology;
const land = feature(
  topology,
  topology.objects.countries as GeometryCollection,
);
export function Atlas({
  places,
  pick,
}: {
  places: Place[];
  pick?: (lng: number, lat: number) => void;
}) {
  const first = places[0];
  const style: StyleSpecification = {
    version: 8,
    sources: {
      land: { type: "geojson", data: land },
      pins: {
        type: "geojson",
        data: {
          type: "FeatureCollection",
          features: places.map((p) => ({
            type: "Feature",
            properties: {},
            geometry: { type: "Point", coordinates: [p.lng, p.lat] },
          })),
        },
      },
    },
    layers: [
      {
        id: "water",
        type: "background",
        paint: { "background-color": c.surface2 },
      },
      {
        id: "land",
        type: "fill",
        source: "land",
        paint: {
          "fill-color": c.background,
          "fill-outline-color": c.borderStrong,
        },
      },
      {
        id: "pins",
        type: "circle",
        source: "pins",
        paint: {
          "circle-color": c.clayText,
          "circle-radius": 6,
          "circle-stroke-width": 2,
          "circle-stroke-color": c.surface,
        },
      },
    ],
  };
  return (
    <Map
      style={{ height: 220 }}
      mapStyle={style}
      onLongPress={(e) => pick?.(...e.nativeEvent.lngLat)}
    >
      <Camera
        initialViewState={{
          center: first ? [first.lng, first.lat] : [25, 30],
          zoom: first ? 5 : 1,
        }}
      />
    </Map>
  );
}
