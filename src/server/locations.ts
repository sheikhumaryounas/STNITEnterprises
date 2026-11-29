import "server-only";
import { City, Country, State } from "country-state-city";
import type { Place } from "@/lib/address";

/**
 * Country → state → city lists for the checkout's address boxes. The dataset (~9 MB) stays on
 * the server: the checkout page gets the country list as a prop and fetches states and cities
 * from /api/locations as the shopper picks a country and state.
 */

const byName = (a: { name: string }, b: { name: string }) => a.name.localeCompare(b.name);

let countryList: Place[] | null = null;
const stateLists = new Map<string, Place[]>();
let cityIndex: Map<string, string[]> | null = null;

export function countries(): Place[] {
  countryList ??= Country.getAllCountries()
    .map((country) => ({ code: country.isoCode, name: country.name }))
    .sort(byName);
  return countryList;
}

export function findCountry(code: string): Place | null {
  return countries().find((country) => country.code === code) ?? null;
}

/** "United States" for "US"; falls back to the code for anything unknown. */
export function countryName(code: string): string {
  return findCountry(code)?.name ?? code;
}

export function statesOf(countryCode: string): Place[] {
  let states = stateLists.get(countryCode);
  if (!states) {
    const seen = new Set<string>();
    states = State.getStatesOfCountry(countryCode)
      .map((state) => ({ code: state.isoCode, name: state.name }))
      // Drop the US Minor Outlying Islands (Baker Island, Wake Island…): nobody ships there.
      .filter((state) => !(countryCode === "US" && state.code.startsWith("UM")))
      .filter((state) => !seen.has(state.name) && seen.add(state.name))
      .sort(byName);
    stateLists.set(countryCode, states);
  }
  return states;
}

/** City suggestions for a state. Not a complete list: customers can still type any city. */
export function citiesOf(countryCode: string, stateCode: string): string[] {
  if (!cityIndex) {
    const index = new Map<string, Set<string>>();
    for (const city of City.getAllCities()) {
      const key = `${city.countryCode}|${city.stateCode}`;
      let names = index.get(key);
      if (!names) index.set(key, (names = new Set()));
      names.add(city.name);
    }
    cityIndex = new Map([...index].map(([key, names]) => [key, [...names].sort((a, b) => a.localeCompare(b))]));
  }
  return cityIndex.get(`${countryCode}|${stateCode}`) ?? [];
}
