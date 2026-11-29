"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { CreditCard, Info, Landmark, Lock, ShoppingBag } from "lucide-react";
import { placeOrder } from "@/actions/checkout";
import { useCart } from "@/lib/cart-store";
import { paymentMethods, type PaymentMethodId } from "@/lib/order";
import {
  DEFAULT_COUNTRY,
  matchPlace,
  phoneError,
  postalCodeError,
  postalCodeLabel,
  postalCodeRequired,
  type Place,
} from "@/lib/address";
import { ComboField } from "@/components/combo-field";
import { formatPrice, site } from "@/lib/site";
import { btnPrimary, cardClass, inputClass, labelClass } from "@/lib/ui";
import { ProductImage } from "@/components/product-image";

const fieldOrder = [
  "email",
  "phone",
  "country",
  "firstName",
  "lastName",
  "company",
  "address1",
  "address2",
  "state",
  "city",
  "zip",
  "notes",
  "agree",
] as const;

type FieldName = (typeof fieldOrder)[number];
type Values = Record<Exclude<FieldName, "agree">, string>;
type Errors = Partial<Record<FieldName, string>>;

const emptyValues: Values = {
  email: "",
  phone: "",
  firstName: "",
  lastName: "",
  company: "",
  address1: "",
  address2: "",
  country: "",
  state: "",
  city: "",
  zip: "",
  notes: "",
};

/** What the form knows about the chosen country while validating. */
type AddressContext = {
  countryCode: string | null;
  /** The country's states; null while they're loading or if they couldn't be loaded. */
  states: Place[] | null;
};

function validate(values: Values, agree: boolean, { countryCode, states }: AddressContext): Errors {
  const errors: Errors = {};
  const v = (name: keyof Values) => values[name].trim();
  const rulesFor = countryCode ?? DEFAULT_COUNTRY;

  if (!v("email")) errors.email = "Enter your email address.";
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v("email")))
    errors.email = "Enter a valid email address, like name@example.com.";

  if (!v("phone")) errors.phone = "Enter a phone number we can reach you on.";
  else {
    const phone = phoneError(rulesFor, v("phone"));
    if (phone) errors.phone = phone;
  }

  if (!v("country")) errors.country = "Choose your country.";
  else if (!countryCode) errors.country = "Choose a country from the list.";

  if (!v("firstName")) errors.firstName = "Enter your first name.";
  if (!v("lastName")) errors.lastName = "Enter your last name.";
  if (!v("address1")) errors.address1 = "Enter your street address.";

  // Countries without a state list (or while it loads) leave the state to the server's check.
  if (countryCode && states?.length) {
    if (!v("state")) errors.state = "Choose your state.";
    else if (!matchPlace(states, v("state"))) errors.state = "Choose a state from the list for this country.";
  }
  if (!v("city")) errors.city = "Enter or choose your city.";

  const zip = postalCodeError(rulesFor, v("zip"));
  if (zip) errors.zip = zip;

  if (!agree) errors.agree = "Please accept the terms to place your order.";
  return errors;
}

type LocationsResponse = { states?: Place[]; cities?: string[] };

/** One request per URL per page load; failed ones are forgotten so they can be retried. */
const locationRequests = new Map<string, Promise<LocationsResponse>>();

function fetchLocations(url: string): Promise<LocationsResponse> {
  let request = locationRequests.get(url);
  if (!request) {
    request = fetch(url).then((response) => {
      if (!response.ok) throw new Error(`Locations request failed: ${response.status}`);
      return response.json() as Promise<LocationsResponse>;
    });
    request.catch(() => locationRequests.delete(url));
    locationRequests.set(url, request);
  }
  return request;
}

/** A country's states or a state's cities from /api/locations. `data` is null while loading or after an error. */
function useLocations(url: string | null) {
  const [result, setResult] = useState<{ url: string; data: LocationsResponse | null } | null>(null);

  useEffect(() => {
    if (!url) return;
    let live = true;
    fetchLocations(url).then(
      (data) => {
        if (live) setResult({ url, data });
      },
      () => {
        if (live) setResult({ url, data: null });
      },
    );
    return () => {
      live = false;
    };
  }, [url]);

  const current = url && result?.url === url ? result : null;
  return { data: current?.data ?? null, loading: Boolean(url) && !current };
}

const paymentIcons: Record<PaymentMethodId, typeof CreditCard> = {
  card: CreditCard,
  bank: Landmark,
};

function RequiredMark() {
  return (
    <span aria-hidden="true" className="ml-0.5 text-sale">
      *
    </span>
  );
}

function TextField({
  name,
  label,
  value,
  error,
  onChange,
  optional,
  ...inputProps
}: {
  name: keyof Values;
  label: string;
  value: string;
  error?: string;
  onChange: (name: keyof Values, value: string) => void;
  optional?: boolean;
} & Omit<React.InputHTMLAttributes<HTMLInputElement>, "onChange" | "value" | "name">) {
  const id = `checkout-${name}`;
  return (
    <div>
      <label htmlFor={id} className={labelClass}>
        {label}
        {optional ? <span className="ml-1.5 font-normal text-muted-foreground">(optional)</span> : <RequiredMark />}
      </label>
      <input
        id={id}
        name={name}
        value={value}
        onChange={(event) => onChange(name, event.target.value)}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        required={!optional}
        className={inputClass}
        {...inputProps}
      />
      {error && (
        <p id={`${id}-error`} className="mt-1.5 text-sm font-medium text-sale">
          {error}
        </p>
      )}
    </div>
  );
}

const stepHeading = "flex items-center gap-3 text-lg font-bold text-foreground";
const stepNumber =
  "grid size-8 shrink-0 place-items-center rounded-full bg-primary font-sans text-sm font-bold text-white";

export function CheckoutView({ enabledMethods, countries }: { enabledMethods: PaymentMethodId[]; countries: Place[] }) {
  const router = useRouter();
  const { items, subtotal, hydrated } = useCart();
  const methods = paymentMethods.filter((method) => enabledMethods.includes(method.id));
  const [values, setValues] = useState<Values>(() => ({
    ...emptyValues,
    country: countries.find((country) => country.code === DEFAULT_COUNTRY)?.name ?? "",
  }));
  const [payment, setPayment] = useState<PaymentMethodId>(methods[0]?.id ?? "card");
  const [agree, setAgree] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState("");
  const [redirecting, setRedirecting] = useState(false);
  const [pending, startTransition] = useTransition();
  const placing = pending || redirecting;

  const total = subtotal + site.shipping.cost;
  // Country → its states → the chosen state's cities.
  const countryCode = matchPlace(countries, values.country)?.code ?? null;
  const statesQuery = useLocations(countryCode ? `/api/locations?country=${countryCode}` : null);
  const states = statesQuery.data?.states ?? null;
  const stateCode = states ? (matchPlace(states, values.state)?.code ?? null) : null;
  const citiesQuery = useLocations(
    countryCode && stateCode ? `/api/locations?country=${countryCode}&state=${encodeURIComponent(stateCode)}` : null,
  );
  const cityOptions = citiesQuery.data?.cities ?? [];
  const stateOptions = states?.map((state) => state.name) ?? [];
  const stateRequired = statesQuery.loading || stateOptions.length > 0;
  const postalRules = countryCode ?? DEFAULT_COUNTRY;
  const errorCount = Object.keys(errors).length;

  // The last country and state the shopper settled on. Switching to a different one clears the
  // fields under it, so a Texas city can't stay behind under Punjab. Going from nothing to a
  // value (as browser autofill does) keeps what's already there.
  const settledCountry = useRef<string | null>(DEFAULT_COUNTRY);
  const settledState = useRef<string | null>(null);

  function handleChange(name: keyof Values, value: string) {
    const cleared: Partial<Values> = {};

    if (name === "country") {
      const code = matchPlace(countries, value)?.code ?? null;
      if (code && code !== settledCountry.current) {
        if (settledCountry.current) Object.assign(cleared, { state: "", city: "" });
        settledCountry.current = code;
        settledState.current = null;
      }
    } else if (name === "state" && states) {
      const code = matchPlace(states, value)?.code ?? null;
      if (code && code !== settledState.current) {
        if (settledState.current) cleared.city = "";
        settledState.current = code;
      }
    }

    setValues((current) => ({ ...current, ...cleared, [name]: value }));
    const touched = [name, ...Object.keys(cleared)] as FieldName[];
    if (touched.some((field) => errors[field])) {
      setErrors((current) => {
        const next = { ...current };
        for (const field of touched) delete next[field];
        return next;
      });
    }
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (placing) return;
    setFormError("");
    const found = validate(values, agree, { countryCode, states });
    setErrors(found);

    const firstInvalid = fieldOrder.find((name) => found[name]);
    if (firstInvalid) {
      document.getElementById(`checkout-${firstInvalid}`)?.focus();
      return;
    }

    // Only product slugs and quantities are sent; the server prices the order itself.
    startTransition(async () => {
      const result = await placeOrder({
        ...values,
        // The server checks the state against this country's list and stores "TX" or "Punjab".
        country: countryCode ?? values.country,
        agree,
        payment,
        lines: items.map(({ product, qty }) => ({ slug: product.slug, qty })),
      });
      if (!result.ok) {
        const serverErrors = (result.fieldErrors ?? {}) as Errors;
        setErrors(serverErrors);
        setFormError(result.error ?? "");
        const first = fieldOrder.find((name) => serverErrors[name]);
        if (first) document.getElementById(`checkout-${first}`)?.focus();
        else window.scrollTo({ top: 0, behavior: "smooth" });
        return;
      }
      setRedirecting(true);
      // The cart is cleared on the confirmation page, so it survives a cancelled card payment.
      if (result.redirectUrl.startsWith("https://")) window.location.assign(result.redirectUrl);
      else router.push(result.redirectUrl);
    });
  }

  if (methods.length === 0) {
    return (
      <div className="rounded-2xl bg-background px-6 py-14 text-center shadow-card">
        <h2 className="text-2xl font-semibold text-foreground">Online checkout is temporarily unavailable</h2>
        <p className="mx-auto mt-2 max-w-md text-muted-foreground">
          Please email <a className="font-semibold text-primary underline" href={`mailto:${site.contact.salesEmail}`}>{site.contact.salesEmail}</a> or
          call <a className="font-semibold text-primary underline" href={site.contact.phoneHref}>{site.contact.phone}</a> to place your order.
        </p>
      </div>
    );
  }

  if (!hydrated || redirecting) {
    return (
      <div aria-busy="true" className="grid gap-5 lg:grid-cols-[1fr_380px]">
        <div className="h-96 animate-pulse rounded-2xl bg-background" />
        <div className="h-72 animate-pulse rounded-2xl bg-background" />
        <p className="sr-only">{placing ? "Placing your order…" : "Loading checkout…"}</p>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="animate-fade-up rounded-2xl bg-background shadow-card px-6 py-16 text-center">
        <span className="mx-auto grid size-20 place-items-center rounded-full bg-primary-soft text-primary">
          <ShoppingBag aria-hidden="true" className="size-9" />
        </span>
        <h2 className="mt-6 text-2xl font-semibold text-foreground">Nothing to check out yet</h2>
        <p className="mx-auto mt-2 max-w-md text-muted-foreground">
          Your cart is empty. Add a product and come back here to place your order.
        </p>
        <Link href="/shop" className={`${btnPrimary} mt-7`}>
          Browse the shop
        </Link>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="grid items-start gap-5 lg:grid-cols-[1fr_380px]"
    >
      <div className="space-y-4">
        {formError && (
          <p role="alert" className="flex items-start gap-3 rounded-2xl border border-sale/40 bg-sale/5 p-4 font-semibold text-sale">
            <Info aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
            {formError}
          </p>
        )}

        {errorCount > 0 && (
          <p role="alert" className="rounded-2xl border border-sale/40 bg-sale/5 p-4 font-semibold text-sale">
            {errorCount === 1
              ? "There is 1 field to fix before you can place your order."
              : `There are ${errorCount} fields to fix before you can place your order.`}
          </p>
        )}

        <div className={cardClass}><fieldset>
          <legend className={stepHeading}>
            <span className={stepNumber}>1</span>
            Contact details
          </legend>
          <div className="mt-5 grid gap-5 sm:grid-cols-2">
            <TextField
              name="email"
              label="Email address"
              type="email"
              autoComplete="email"
              inputMode="email"
              value={values.email}
              error={errors.email}
              onChange={handleChange}
            />
            <TextField
              name="phone"
              label="Phone number"
              type="tel"
              autoComplete="tel"
              inputMode="tel"
              value={values.phone}
              error={errors.phone}
              onChange={handleChange}
            />
          </div>
        </fieldset></div>

        <div className={cardClass}><fieldset>
          <legend className={stepHeading}>
            <span className={stepNumber}>2</span>
            Shipping address
          </legend>
          <div className="mt-5 grid gap-5 sm:grid-cols-2">
            {/* Country first (as on Amazon, eBay, Shopify): it decides the state list, city list and postal code rules below. */}
            <div className="sm:col-span-2">
              <ComboField
                id="checkout-country"
                name="country"
                label={
                  <>
                    Country / Region
                    <RequiredMark />
                  </>
                }
                autoComplete="country-name"
                placeholder="Type or choose"
                options={countries.map((country) => country.name)}
                value={values.country}
                error={errors.country}
                onChange={(value) => handleChange("country", value)}
              />
            </div>
            <TextField
              name="firstName"
              label="First name"
              autoComplete="given-name"
              value={values.firstName}
              error={errors.firstName}
              onChange={handleChange}
            />
            <TextField
              name="lastName"
              label="Last name"
              autoComplete="family-name"
              value={values.lastName}
              error={errors.lastName}
              onChange={handleChange}
            />
            <div className="sm:col-span-2">
              <TextField
                name="company"
                label="Company"
                optional
                autoComplete="organization"
                value={values.company}
                onChange={handleChange}
              />
            </div>
            <div className="sm:col-span-2">
              <TextField
                name="address1"
                label="Street address"
                autoComplete="address-line1"
                value={values.address1}
                error={errors.address1}
                onChange={handleChange}
              />
            </div>
            <div className="sm:col-span-2">
              <TextField
                name="address2"
                label="Apartment, suite, unit"
                optional
                autoComplete="address-line2"
                value={values.address2}
                onChange={handleChange}
              />
            </div>
            {/* State comes from the chosen country; City suggestions come from the chosen state (any city can still be typed). */}
            <ComboField
              id="checkout-state"
              name="state"
              label={
                <>
                  {countryCode === "US" ? "State" : "State / Province"}
                  {stateRequired ? (
                    <RequiredMark />
                  ) : (
                    <span className="ml-1.5 font-normal text-muted-foreground">(optional)</span>
                  )}
                </>
              }
              autoComplete="address-level1"
              placeholder={
                !countryCode
                  ? "Choose a country first"
                  : statesQuery.loading
                    ? "Loading…"
                    : stateOptions.length
                      ? "Type or choose"
                      : undefined
              }
              options={stateOptions}
              value={values.state}
              error={errors.state}
              onChange={(value) => handleChange("state", value)}
            />
            <ComboField
              id="checkout-city"
              name="city"
              label={
                <>
                  City
                  <RequiredMark />
                </>
              }
              autoComplete="address-level2"
              placeholder={
                !stateCode && stateRequired
                  ? "Choose a state first"
                  : citiesQuery.loading
                    ? "Loading…"
                    : cityOptions.length
                      ? "Type or choose"
                      : undefined
              }
              options={cityOptions}
              value={values.city}
              error={errors.city}
              onChange={(value) => handleChange("city", value)}
            />
            <TextField
              name="zip"
              label={postalCodeLabel(postalRules)}
              optional={!postalCodeRequired(postalRules)}
              autoComplete="postal-code"
              inputMode={postalRules === "US" ? "numeric" : "text"}
              value={values.zip}
              error={errors.zip}
              onChange={handleChange}
            />
          </div>

          <p className="mt-5 flex items-center justify-between gap-4 rounded-2xl border border-border bg-surface p-4 text-[15px]">
            <span>
              <span className="block font-semibold text-foreground">{site.shipping.label}</span>
              <span className="text-muted-foreground">{site.shipping.estimate}</span>
            </span>
            <span className="font-semibold text-primary">Free</span>
          </p>
        </fieldset></div>

        <div className={cardClass}><fieldset>
          <legend className={stepHeading}>
            <span className={stepNumber}>3</span>
            Payment method
          </legend>
          <div className="mt-5 space-y-3">
            {methods.map((method) => {
              const Icon = paymentIcons[method.id];
              const selected = payment === method.id;
              return (
                <div
                  key={method.id}
                  className={`rounded-2xl border transition-[border-color,background-color,box-shadow] duration-200 ${
                    selected
                      ? "border-primary bg-primary-soft/60 shadow-[0_0_0_1px_var(--color-primary)]"
                      : "border-border bg-background hover:border-foreground/30"
                  }`}
                >
                  <label className="flex min-h-14 cursor-pointer items-center gap-3 px-4">
                    <input
                      type="radio"
                      name="payment"
                      value={method.id}
                      checked={selected}
                      onChange={() => setPayment(method.id)}
                      className="size-5 accent-primary"
                    />
                    <Icon aria-hidden="true" className="size-5 text-primary" />
                    <span className="font-semibold text-foreground">{method.label}</span>
                  </label>
                  {selected && (
                    <div className="animate-fade-up px-4 pb-4">
                      <p className="rounded-xl border border-border bg-background p-4 text-[15px] text-muted-foreground">
                        {method.note}
                      </p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </fieldset></div>

        <div className={cardClass}>
          <label htmlFor="checkout-notes" className={labelClass}>
            Order notes
            <span className="ml-1.5 font-normal text-muted-foreground">(optional)</span>
          </label>
          <textarea
            id="checkout-notes"
            name="notes"
            rows={3}
            value={values.notes}
            onChange={(event) => handleChange("notes", event.target.value)}
            placeholder="Delivery instructions, purchase order number…"
            className={`${inputClass} py-3`}
          />
        </div>
      </div>

      <section
        aria-labelledby="checkout-summary-title"
        className="rounded-2xl bg-background p-5 shadow-card lg:sticky lg:top-24"
      >
        <div className="flex items-baseline justify-between gap-4">
          <h2 id="checkout-summary-title" className="text-xl font-semibold text-foreground">
            Your order
          </h2>
          <Link
            href="/cart"
            className="-my-3 inline-block py-3 text-sm font-semibold text-primary underline decoration-brand decoration-2 underline-offset-4 hover:text-primary-hover"
          >
            Edit cart
          </Link>
        </div>

        <ul className="mt-4 divide-y divide-border">
          {items.map(({ product, qty, lineTotal }) => (
            <li key={product.slug} className="flex items-center gap-3 py-3">
              <div className="relative shrink-0">
                <ProductImage
                  image={product.image}
                  alt=""
                  sizes="64px"
                  className="size-16 rounded-xl border border-border"
                />
                <span className="absolute -top-2 -right-2 grid h-6 min-w-6 place-items-center rounded-full bg-foreground px-1.5 text-xs font-bold text-white tabular-nums">
                  <span className="sr-only">Quantity </span>
                  {qty}
                </span>
              </div>
              <p className="line-clamp-2 min-w-0 flex-1 text-[15px] leading-snug font-medium text-foreground">
                {product.name}
              </p>
              <p className="shrink-0 font-semibold text-foreground tabular-nums">
                {formatPrice(lineTotal)}
              </p>
            </li>
          ))}
        </ul>

        <dl className="mt-2 space-y-3 border-t border-border pt-4 text-[15px]">
          <div className="flex justify-between gap-4">
            <dt className="text-muted-foreground">Subtotal</dt>
            <dd className="font-semibold text-foreground tabular-nums">{formatPrice(subtotal)}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-muted-foreground">Shipping</dt>
            <dd className="font-semibold text-primary">Free</dd>
          </div>
          <div className="flex items-baseline justify-between gap-4 border-t border-border pt-4">
            <dt className="text-base font-semibold text-foreground">Total</dt>
            <dd className="font-heading text-2xl font-bold text-foreground tabular-nums">
              {formatPrice(total)}
            </dd>
          </div>
        </dl>

        <div className="mt-5">
          <label className="flex cursor-pointer items-start gap-3 text-[15px] text-foreground">
            <input
              id="checkout-agree"
              type="checkbox"
              checked={agree}
              onChange={(event) => {
                setAgree(event.target.checked);
                if (errors.agree) {
                  setErrors((current) => {
                    const next = { ...current };
                    delete next.agree;
                    return next;
                  });
                }
              }}
              aria-invalid={errors.agree ? true : undefined}
              aria-describedby={errors.agree ? "checkout-agree-error" : undefined}
              className="mt-0.5 size-5 shrink-0 accent-primary"
            />
            <span>
              I agree to the{" "}
              <Link
                href="/support/terms-conditions"
                target="_blank"
                className="font-semibold text-primary underline decoration-brand decoration-2 underline-offset-4"
              >
                Terms &amp; Conditions
              </Link>{" "}
              and{" "}
              <Link
                href="/support/return-policy"
                target="_blank"
                className="font-semibold text-primary underline decoration-brand decoration-2 underline-offset-4"
              >
                Return/Refund policy
              </Link>
              .
            </span>
          </label>
          {errors.agree && (
            <p id="checkout-agree-error" className="mt-1.5 text-sm font-medium text-sale">
              {errors.agree}
            </p>
          )}
        </div>

        <button type="submit" disabled={placing} aria-busy={placing || undefined} className={`${btnPrimary} mt-5 w-full disabled:opacity-70`}>
          <Lock aria-hidden="true" className="size-4" />
          {placing
            ? "Placing your order…"
            : payment === "card"
              ? `Continue to payment · ${formatPrice(total)}`
              : `Place order · ${formatPrice(total)}`}
        </button>
        {payment === "card" && (
          <p className="mt-3 text-center text-[13px] text-muted-foreground">You&apos;ll be taken to Stripe to pay securely.</p>
        )}
      </section>
    </form>
  );
}
