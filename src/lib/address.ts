/**
 * Address rules shared by the checkout form (quick feedback) and the server (trusted checks).
 * The country/state/city lists themselves live on the server (src/server/locations.ts).
 */

export type Place = { code: string; name: string };

export const DEFAULT_COUNTRY = "US";

/** Countries whose state codes are the familiar postal abbreviations (TX, ON, NSW): store the code. */
const ABBREVIATED_STATES = new Set(["US", "CA", "AU"]);

/** Countries that don't use postal codes, so the box is optional there. */
const NO_POSTAL_CODE = new Set([
  "AE", "AG", "AO", "AW", "BF", "BI", "BJ", "BO", "BS", "BW", "BZ", "CD", "CF", "CG", "CI", "CK", "CM", "DJ", "DM", "ER",
  "FJ", "GA", "GD", "GH", "GM", "GQ", "GY", "HK", "JM", "KI", "KM", "KN", "KP", "LC", "ML", "MO", "MR", "MW", "NA", "NR",
  "NU", "QA", "RW", "SB", "SC", "SL", "SO", "SR", "ST", "SY", "TF", "TG", "TK", "TL", "TO", "TT", "TV", "UG", "VU", "YE",
  "ZW",
]);

/** "Texas", "texas" or "TX" → the Texas entry. Null when nothing in the list matches. */
export function matchPlace(places: Place[], text: string): Place | null {
  const value = text.trim().toLowerCase();
  if (!value) return null;
  return places.find((place) => place.name.toLowerCase() === value || place.code.toLowerCase() === value) ?? null;
}

/** What the order stores in its state column: "TX" in the US, "Punjab" in Pakistan. */
export function stateValueFor(countryCode: string, state: Place): string {
  return ABBREVIATED_STATES.has(countryCode) ? state.code : state.name;
}

export function postalCodeRequired(countryCode: string): boolean {
  return !NO_POSTAL_CODE.has(countryCode);
}

export function postalCodeLabel(countryCode: string): string {
  return countryCode === "US" ? "ZIP code" : "Postal code";
}

/** Error message for the postal code, or null when it's fine. */
export function postalCodeError(countryCode: string, value: string): string | null {
  const zip = value.trim();
  if (!zip) return postalCodeRequired(countryCode) ? `Enter your ${postalCodeLabel(countryCode)}.` : null;
  if (countryCode === "US") return /^\d{5}(-\d{4})?$/.test(zip) ? null : "Enter a 5-digit ZIP code, like 33702.";
  return /^[A-Za-z0-9][A-Za-z0-9 -]{1,9}$/.test(zip) ? null : "Enter a valid postal code.";
}

/** US numbers need the area code (10 digits); other countries' numbers can be shorter. */
export function phoneError(countryCode: string, value: string): string | null {
  const digits = value.replace(/\D/g, "").length;
  if (countryCode === "US") return digits >= 10 ? null : "Enter a full phone number, including area code.";
  return digits >= 7 ? null : "Enter a full phone number, including the country or area code.";
}

/** "Austin, TX 78701" / "Lahore, Punjab 54000" / "Doha" (no state or postal code). */
export function cityLine(address: { city: string; state: string; zip: string }): string {
  const region = [address.state, address.zip].filter(Boolean).join(" ");
  return [address.city, region].filter(Boolean).join(", ");
}
