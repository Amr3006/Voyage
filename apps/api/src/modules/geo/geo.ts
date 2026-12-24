import cities from "all-the-cities";
import {
  Controller,
  Get,
  Injectable,
  Req,
  Res,
  UseFilters,
  UseGuards,
} from "@nestjs/common";
import type { Request, Response } from "express";
import { z } from "zod";
import { Errors, Limits } from "../identity/identity";
import { Sessions } from "../identity/sessions";
import { Database } from "../identity/database";
import { invalid } from "../identity/security";
import { lat, lng } from "../itinerary/planner";
type Point = { lat: number; lng: number };
type Result = Point & {
  provider: string;
  providerPlaceId: string;
  name: string;
  address: string;
  attribution: string;
};
export abstract class GeocodingProvider {
  abstract search(q: string, limit: number, near?: Point): Result[];
}
const normalize = (s: string) =>
  s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
function distance(a: Point, b: Point) {
  const rad = Math.PI / 180;
  return (
    Math.sin(((a.lat - b.lat) * rad) / 2) ** 2 +
    Math.cos(a.lat * rad) *
      Math.cos(b.lat * rad) *
      Math.sin(((a.lng - b.lng) * rad) / 2) ** 2
  );
}
@Injectable()
export class LocalCities implements GeocodingProvider {
  private cache = new Map<string, { until: number; data: Result[] }>();
  private cities = cities.map((c) => ({
    name: c.name,
    search: normalize(c.name),
    address: c.country,
    population: c.population,
    id: String(c.cityId),
    lat: c.loc.coordinates[1],
    lng: c.loc.coordinates[0],
  }));
  search(query: string, limit: number, near?: Point) {
    const q = normalize(query),
      key = JSON.stringify([q, limit, near]);
    const hit = this.cache.get(key);
    if (hit && hit.until > Date.now()) return hit.data;
    const matches = this.cities.filter((c) => c.search.includes(q));
    const rank = (c: (typeof matches)[number]) => [
      q && c.search === q ? 0 : c.search.startsWith(q) ? 1 : 2,
      near ? distance(c, near) : 0,
      -c.population,
    ];
    const data = matches
      .map((c) => ({ c, r: rank(c) }))
      .sort((a, b) => a.r[0] - b.r[0] || a.r[1] - b.r[1] || a.r[2] - b.r[2])
      .slice(0, limit)
      .map(({ c }) => ({
        provider: "geonames",
        providerPlaceId: c.id,
        name: c.name,
        address: c.address,
        lat: c.lat,
        lng: c.lng,
        attribution: "GeoNames · CC BY 4.0",
      }));
    if (this.cache.size >= 256)
      this.cache.delete(this.cache.keys().next().value!);
    this.cache.set(key, { until: Date.now() + 3600000, data });
    return data;
  }
}
const number = z.string().trim().min(1).pipe(z.coerce.number());
const point = z.strictObject({ lat: number.pipe(lat), lng: number.pipe(lng) });
@Controller("v1/geo")
@UseFilters(Errors)
@UseGuards(Limits)
export class GeoController {
  constructor(
    private sessions: Sessions,
    private db: Database,
    private provider: GeocodingProvider,
  ) {}
  private async authorize(r: Request, res: Response) {
    const id = await this.sessions.authorized(
      r.headers.authorization,
      async (_, id) => id,
    );
    await this.db.limit("geo:" + id, 60, 60, res);
  }
  @Get("places/search")
  async search(@Req() r: Request, @Res({ passthrough: true }) res: Response) {
    await this.authorize(r, res);
    const p = point
      .partial()
      .extend({
        q: z.string().trim().min(2).max(100),
        limit: z.coerce.number().int().min(1).max(10).default(5),
      })
      .parse(r.query);
    if ((p.lat === undefined) !== (p.lng === undefined)) throw invalid();
    return {
      data: this.provider.search(
        p.q,
        p.limit,
        p.lat === undefined ? undefined : { lat: p.lat, lng: p.lng! },
      ),
    };
  }
  @Get("reverse")
  async reverse(@Req() r: Request, @Res({ passthrough: true }) res: Response) {
    await this.authorize(r, res);
    return this.provider.search("", 1, point.parse(r.query))[0];
  }
}
