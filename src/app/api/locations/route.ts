import { connection, type NextRequest } from "next/server";
import { citiesOf, findCountry, statesOf } from "@/server/locations";

const cacheHeaders = { "Cache-Control": "public, max-age=86400, s-maxage=86400, stale-while-revalidate=604800" };

/**
 * Address suggestions for the checkout form:
 * - ?country=PK            → { states: [{ code, name }] }
 * - ?country=PK&state=PB   → { cities: ["Lahore", ...] }
 */
export async function GET(request: NextRequest) {
  await connection();
  const params = request.nextUrl.searchParams;
  const country = (params.get("country") ?? "").toUpperCase();
  const state = params.get("state");

  if (!findCountry(country)) return Response.json({ error: "Unknown country" }, { status: 400 });

  if (state === null) return Response.json({ states: statesOf(country) }, { headers: cacheHeaders });
  if (!statesOf(country).some((entry) => entry.code === state)) {
    return Response.json({ error: "Unknown state" }, { status: 400 });
  }
  return Response.json({ cities: citiesOf(country, state) }, { headers: cacheHeaders });
}
