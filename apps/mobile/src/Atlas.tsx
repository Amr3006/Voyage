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
  route = [],
  pick,
}: {
  places: Place[];
  route?: Place[];
  pick?: (lng: number, lat: number) => void;
}) {
  const first = route[0] ?? places[0];
  const style: StyleSpecification = {
    version: 8,
    sources: {
      route: {
        type: "geojson",
        data: {
          type: "FeatureCollection",
          features:
            route.length < 2
              ? []
              : [
                  {
                    type: "Feature",
                    properties: {},
                    geometry: {
                      type: "LineString",
                      coordinates: route.map((p) => [p.lng, p.lat]),
                    },
                  },
                ],
        },
      },
      land: { type: "geojson", data: land },
      pins: {
        type: "geojson",
        data: {
          type: "FeatureCollection",
          features: [...places, ...route].map((p) => ({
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
        paint: { "background-color": c.water },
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
        id: "route",
        type: "line",
        source: "route",
        paint: {
          "line-color": c.primary,
          "line-width": 4,
          "line-dasharray": [2, 1],
        },
      },
      {
        id: "pins",
        type: "circle",
        source: "pins",
        paint: {
          "circle-color": c.clayText,
          "circle-radius": 8,
          "circle-stroke-width": 3,
          "circle-stroke-color": c.surface,
        },
      },
    ],
  };
  return (
    <Map
      style={{ height: 264 }}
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
