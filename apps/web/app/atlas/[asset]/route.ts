import { readFile } from "node:fs/promises";
import cities from "all-the-cities";
import { join } from "node:path";
import { feature } from "topojson-client";
export const dynamic = "force-static";
export function generateStaticParams() {
  return [
    "cities-world",
    ...Array.from({ length: 18 }, (_, i) => "cities-" + i),
    "land",
    "maplibre-gl-worker.mjs",
    "maplibre-gl-shared.mjs",
  ].map((asset) => ({ asset }));
}
export const dynamicParams = false;
export async function GET(
  _: Request,
  context: { params: Promise<{ asset: string }> },
) {
  const { asset } = await context.params;
  const root = join(process.cwd(), "node_modules");
  // Generate regional label files at build time. No user coordinates go into the URL.
  if (asset.startsWith("cities-")) {
    const band = Number(asset.slice(7));
    return Response.json(
      cities
        .filter((c) =>
          asset === "cities-world"
            ? c.population >= 200000
            : Math.floor((c.loc.coordinates[0] + 180) / 20) === band,
        )
        .sort((a, b) => b.population - a.population)
        .map((c) => [...c.loc.coordinates, c.name]),
    );
  }
  if (asset === "land") {
    const atlas = JSON.parse(
      await readFile(join(root, "world-atlas/countries-10m.json"), "utf8"),
    );
    // Four decimals preserve more detail than the regional source geometry.
    return new Response(
      JSON.stringify(feature(atlas, atlas.objects.countries), (_, value) =>
        typeof value === "number" ? Math.round(value * 10000) / 10000 : value,
      ),
      { headers: { "Content-Type": "application/geo+json" } },
    );
  }
  if (!["maplibre-gl-worker.mjs", "maplibre-gl-shared.mjs"].includes(asset))
    return new Response(null, { status: 404 });
  return new Response(
    await readFile(join(root, "maplibre-gl/dist", asset), "utf8"),
    { headers: { "Content-Type": "text/javascript" } },
  );
}
