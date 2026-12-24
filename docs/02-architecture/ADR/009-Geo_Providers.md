# ADR-009: Map, geocoding and routing providers behind ports

- **Status:** Proposed (accepted on approval of the Phase 1 blueprint)
- **Date:** 2026-12-19
- **Deciders:** Amr (project owner)
- **Supersedes / related:** see Technology_Stack.md, System_Architecture.md

## Context

OpenStreetMap data is free, but the public OSM tile servers, Nominatim and OSRM demo servers have usage policies that disallow heavy or app-production use (e.g. no autocomplete on Nominatim, caching and attribution duties). Offline map regions need tile packs. Terms change; they must be re-read before launch.

## Decision

Use **MapLibre** clients and isolate vendors behind `GeocodingProvider`, `RoutingProvider`, tile style URL and `FxProvider` ports. Tiles: **Protomaps PMTiles** hosted on object storage (open format; supports offline packs) or a free-tier tile vendor; geocoding: **Photon**-compatible or hosted free-tier geocoder behind a caching, throttled server proxy; routing: hosted free-tier engine (e.g. OpenRouteService) or self-hosted Valhalla later; a **straight-line estimate fallback** keeps travel times available. Always display provider attribution. A Sprint-5 spike selects concrete vendors and records terms reviewed.

## Alternatives considered

- *Public OSM endpoints directly from clients:* policy violation risk and no control.
- *Google/Mapbox:* paid/quota and licensing constraints; against the free/open brief.
- *Self-host everything now:* operational cost without need.

## Consequences and trade-offs

(+) No lock-in, policy-safe, offline-capable. (−) Quality/coverage of free routing varies; mitigations: caching, fallbacks, provider swap. Unverified: specific vendor free-tier limits (R-05).

## Verification

Traceable through the requirements listed in the RTM; tests are defined in Test_Cases.md. The S4 local adapter uses a GeoNames index and a MapLibre style backed by Natural Earth geometry and town labels served by the web process. This keeps the local installation independent of public endpoints and hosted credentials. The geocoding port supports replacing this limited regional dataset later. The hosted tile, geocoder and routing decisions remain open for deployment.
