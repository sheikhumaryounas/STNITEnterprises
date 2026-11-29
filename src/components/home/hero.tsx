"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { ArrowRight, ChevronLeft, ChevronRight, Pause, Play, ShieldCheck, Truck, Wrench } from "lucide-react";
import { getCategory, products, type Product } from "@/lib/catalog";
import { formatPrice } from "@/lib/site";

/**
 * Campaign banner in the style of big marketplaces: one bold panel per category with a
 * collage of real product photos on the right. Each slide animates in when it becomes
 * active (headline words, then the product cards), cards float gently and follow the mouse.
 *
 * Use products with a real manufacturer photo (public/images/products) for the collage.
 */

type Tone = "dark" | "light";

type Theme = {
  tone: Tone;
  /** Panel colour (also behind the controls on phones). */
  base: string;
  /** Background gradient drawn over `base`. */
  gradient: string;
  /** Three glow colours that drift behind the collage. */
  glows: [string, string, string];
};

type Campaign = {
  category: string;
  headline: string;
  text: string;
  /** Collage, biggest card first. 1–3 part numbers. */
  mpns: string[];
  theme: Theme;
};

const campaigns: Campaign[] = [
  {
    category: "servers-workstations",
    headline: "Rack servers, ready to deploy.",
    text: "HPE and Dell servers, plus the memory, drives and power to fill them.",
    mpns: ["868703-B21", "450-AEBN", "M393A4K40DB2-CVF"],
    theme: {
      tone: "light",
      base: "#bbf7d0",
      gradient: "linear-gradient(125deg, #dcfce7 0%, #bbf7d0 60%, #86efac 100%)",
      glows: ["#ffffff", "#4ade80", "#f0fdf4"],
    },
  },
  {
    category: "memory",
    headline: "Server memory that just fits.",
    text: "ECC registered DDR4 from Samsung, Kingston and Dell, matched to your server.",
    mpns: ["M393A4K40DB2-CVF", "KSM26RS4/16HDI", "A8711887"],
    theme: {
      tone: "light",
      base: "#e2e8f0",
      gradient: "linear-gradient(125deg, #f8fafc 0%, #e2e8f0 55%, #cbd5e1 100%)",
      glows: ["#ffffff", "#94a3b8", "#f1f5f9"],
    },
  },
  {
    category: "hard-drives",
    headline: "Enterprise drives, tested and ready.",
    text: "SAS and SATA hard drives and SSDs from Seagate, Dell and Samsung.",
    mpns: ["ST4000NM000A", "MZ7LH960HAJR", "400-AJPI"],
    theme: {
      tone: "light",
      base: "#ddd6fe",
      gradient: "linear-gradient(125deg, #ede9fe 0%, #ddd6fe 60%, #c4b5fd 100%)",
      glows: ["#ffffff", "#a78bfa", "#f5f3ff"],
    },
  },
  {
    category: "storage-arrays",
    headline: "Storage that grows with you.",
    text: "Synology desktop and rack NAS, ready for your drives.",
    mpns: ["DS920+", "RS1221+", "ST4000NM000A"],
    theme: {
      tone: "light",
      base: "#bfdbfe",
      gradient: "linear-gradient(125deg, #e0f2fe 0%, #bfdbfe 60%, #93c5fd 100%)",
      glows: ["#ffffff", "#60a5fa", "#e0f2fe"],
    },
  },
  {
    category: "networking",
    headline: "Switching that keeps up.",
    text: "Managed Aruba and Cisco switches, routers and the cables to connect them.",
    mpns: ["JL253A", "MV799"],
    theme: {
      tone: "light",
      base: "#fbcfe8",
      gradient: "linear-gradient(125deg, #fce7f3 0%, #fbcfe8 60%, #f9a8d4 100%)",
      glows: ["#ffffff", "#f472b6", "#fdf2f8"],
    },
  },
  {
    category: "power-supplies",
    headline: "Power that keeps racks running.",
    text: "Hot-plug redundant PSUs for Dell PowerEdge and HPE ProLiant servers.",
    mpns: ["450-AEBN", "720479-B21"],
    theme: {
      tone: "light",
      base: "#fed7aa",
      gradient: "linear-gradient(125deg, #ffedd5 0%, #fed7aa 60%, #fdba74 100%)",
      glows: ["#ffffff", "#fb923c", "#fff7ed"],
    },
  },
];

type Slide = Campaign & { items: Product[]; from: number | null };

const slides: Slide[] = campaigns
  .map((campaign) => {
    const items = campaign.mpns
      .map((mpn) => products.find((product) => product.mpn === mpn))
      .filter((product): product is Product => product !== undefined && product.stock !== "out");
    const prices = products
      .filter((product) => product.category === campaign.category && product.stock !== "out")
      .map((product) => product.price);
    return { ...campaign, items, from: prices.length ? Math.min(...prices) : null };
  })
  .filter((slide) => slide.items.length > 0);

const INTERVAL = 7000;

/**
 * Where the collage cards sit, by number of cards: percent of the photo area, which is about
 * 4:3 on phones and 3:2 on desktop. Cards are square, so their height is their width.
 */
const LAYOUTS: Record<number, { left: string; top: string; width: string; tilt: number; depth: number }[]> = {
  1: [{ left: "25%", top: "10%", width: "50%", tilt: -2, depth: 18 }],
  2: [
    { left: "8%", top: "11%", width: "50%", tilt: -3, depth: 14 },
    { left: "58%", top: "38%", width: "34%", tilt: 4, depth: 30 },
  ],
  3: [
    { left: "6%", top: "12%", width: "46%", tilt: -3, depth: 12 },
    { left: "60%", top: "8%", width: "30%", tilt: 5, depth: 26 },
    { left: "55%", top: "46%", width: "31%", tilt: -4, depth: 34 },
  ],
};

export function Hero() {
  const [index, setIndex] = useState(0);
  const [userPaused, setUserPaused] = useState(false);
  const [keyboardInside, setKeyboardInside] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [hidden, setHidden] = useState(false);
  const swipeStart = useRef<number | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const count = slides.length;

  const go = useCallback((next: number) => setIndex(((next % count) + count) % count), [count]);

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReducedMotion(query.matches);
    update();
    query.addEventListener("change", update);
    const onVisibility = () => setHidden(document.hidden);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      query.removeEventListener("change", update);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  // The active progress bar's CSS animation is the timer: when it ends we advance, and
  // pausing the animation pauses the slideshow at exactly the same point.
  const playing = !userPaused && !reducedMotion && count > 1;
  const running = playing && !keyboardInside && !hidden;

  /** Mouse parallax: the product cards follow the pointer (CSS variables, no re-render). */
  function handlePointerMove(event: React.PointerEvent<HTMLDivElement>) {
    if (event.pointerType !== "mouse" || reducedMotion || !panelRef.current) return;
    const rect = panelRef.current.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    const y = ((event.clientY - rect.top) / rect.height) * 2 - 1;
    panelRef.current.style.setProperty("--mx", x.toFixed(3));
    panelRef.current.style.setProperty("--my", y.toFixed(3));
  }

  function resetPointer() {
    panelRef.current?.style.setProperty("--mx", "0");
    panelRef.current?.style.setProperty("--my", "0");
  }

  if (count === 0) return null;
  const active = slides[index];
  const dark = active.theme.tone === "dark";

  return (
    <section aria-roledescription="carousel" aria-label="Featured products" className="bg-canvas pt-3 sm:pt-5">
      <h1 className="sr-only">STN IT Enterprise: servers, parts and storage, sourced right</h1>

      <div className="container-page">
        <div
          ref={panelRef}
          className="hero-panel relative isolate overflow-hidden rounded-3xl shadow-card transition-[background-color] duration-700"
          // Shows only for a moment before the first background paints.
          style={{ backgroundColor: active.theme.base }}
          onPointerMove={handlePointerMove}
          onPointerLeave={resetPointer}
          // Only keyboard focus pauses (a mouse click on an arrow should not).
          onFocus={(event) => {
            if (event.target.matches(":focus-visible")) setKeyboardInside(true);
          }}
          onBlur={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget)) setKeyboardInside(false);
          }}
        >
          {/* Backgrounds cover the whole panel, including the controls strip on phones. */}
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
            {slides.map((slide, i) => (
              <SlideBackground key={slide.category} theme={slide.theme} active={i === index} />
            ))}
          </div>

          <div
            aria-live={running ? "off" : "polite"}
            className="grid touch-pan-y"
            onPointerDown={(event) => {
              if (event.pointerType !== "mouse") swipeStart.current = event.clientX;
            }}
            onPointerUp={(event) => {
              if (swipeStart.current === null) return;
              const delta = event.clientX - swipeStart.current;
              swipeStart.current = null;
              if (Math.abs(delta) > 50) go(index + (delta < 0 ? 1 : -1));
            }}
            onPointerCancel={() => {
              swipeStart.current = null;
            }}
          >
            {slides.map((slide, i) => (
              <SlidePanel key={slide.category} slide={slide} position={i} total={count} active={i === index} />
            ))}
          </div>

          {/* Controls: bottom of the text column */}
          <div className="relative z-10 flex items-center gap-3 px-5 pb-5 sm:px-8 md:absolute md:bottom-0 md:left-0 md:w-1/2 md:px-10 md:pb-7 lg:px-12">
            <div className="flex items-center gap-1.5" role="group" aria-label="Choose slide">
              {slides.map((slide, i) => {
                const current = i === index;
                return (
                  <button
                    key={slide.category}
                    type="button"
                    onClick={() => go(i)}
                    aria-label={`Slide ${i + 1}: ${slide.headline}`}
                    aria-current={current ? "true" : undefined}
                    className="group flex h-11 items-center"
                  >
                    <span
                      className={`relative block h-1.5 overflow-hidden rounded-full transition-[width,background-color] duration-300 ${
                        current ? "w-10" : "w-4"
                      } ${dark ? "bg-white/25 group-hover:bg-white/40" : "bg-foreground/15 group-hover:bg-foreground/30"}`}
                    >
                      {current && (
                        <span
                          key={`bar-${index}`}
                          className={`absolute inset-0 origin-left rounded-full ${dark ? "bg-lime" : "bg-primary"} ${
                            playing ? "animate-hero-progress" : ""
                          }`}
                          style={{ animationDuration: `${INTERVAL}ms`, animationPlayState: running ? "running" : "paused" }}
                          onAnimationEnd={playing ? () => go(index + 1) : undefined}
                        />
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
            <div className="ml-auto flex items-center gap-1.5">
              <button type="button" onClick={() => go(index - 1)} aria-label="Previous slide" className={controlButton(dark)}>
                <ChevronLeft aria-hidden="true" className="size-5" />
              </button>
              {!reducedMotion && (
                <button
                  type="button"
                  onClick={() => setUserPaused((value) => !value)}
                  aria-label={userPaused ? "Play slideshow" : "Pause slideshow"}
                  className={controlButton(dark)}
                >
                  {userPaused ? <Play aria-hidden="true" className="size-4" /> : <Pause aria-hidden="true" className="size-4" />}
                </button>
              )}
              <button type="button" onClick={() => go(index + 1)} aria-label="Next slide" className={controlButton(dark)}>
                <ChevronRight aria-hidden="true" className="size-5" />
              </button>
            </div>
          </div>
        </div>

        <ul className="flex flex-wrap gap-x-8 gap-y-2 px-1 pt-4 text-[14px] text-muted-foreground">
          <li className="flex items-center gap-2">
            <Truck aria-hidden="true" className="size-4 text-primary" />
            Ships in 2–5 business days in the US
          </li>
          <li className="flex items-center gap-2">
            <ShieldCheck aria-hidden="true" className="size-4 text-primary" />
            Certified sourcing
          </li>
          <li className="flex items-center gap-2">
            <Wrench aria-hidden="true" className="size-4 text-primary" />
            Expert procurement team
          </li>
        </ul>
      </div>
    </section>
  );
}

function controlButton(dark: boolean) {
  return `grid size-11 place-items-center rounded-full border backdrop-blur-sm transition-colors duration-200 ${
    dark
      ? "border-white/25 bg-white/10 text-white hover:border-white/60 hover:bg-white/20"
      : "border-foreground/15 bg-white/70 text-foreground hover:border-foreground/40 hover:bg-white"
  }`;
}

/** Gradient, drifting glows and a dot grid. Crossfades with its slide. */
function SlideBackground({ theme, active }: { theme: Theme; active: boolean }) {
  const dark = theme.tone === "dark";
  return (
    <div
      className={`hero-slide absolute inset-0 overflow-hidden transition-opacity duration-700 ease-out ${
        active ? "is-active opacity-100" : "opacity-0"
      }`}
    >
      <div className="hero-bg absolute inset-0" style={{ background: theme.gradient }} />
      <span
        className="hero-glow-a absolute top-[-20%] right-[-5%] size-[55%] rounded-full blur-3xl"
        style={{ background: theme.glows[0], opacity: dark ? 0.35 : 0.7 }}
      />
      <span
        className="hero-glow-b absolute bottom-[-25%] left-[35%] size-[45%] rounded-full blur-3xl"
        style={{ background: theme.glows[1], opacity: dark ? 0.3 : 0.45 }}
      />
      <span
        className="hero-glow-c absolute top-[10%] left-[-10%] size-[35%] rounded-full blur-3xl"
        style={{ background: theme.glows[2], opacity: dark ? 0.18 : 0.5 }}
      />
      <div className={`hero-dots absolute inset-0 ${dark ? "text-white/[0.07]" : "text-foreground/[0.06]"}`} />
    </div>
  );
}

/** Inline custom properties (CSS variables) for the animation timing. */
function vars(values: Record<string, string | number>): CSSProperties {
  return values as CSSProperties;
}

function SlidePanel({ slide, position, total, active }: { slide: Slide; position: number; total: number; active: boolean }) {
  const category = getCategory(slide.category);
  const dark = slide.theme.tone === "dark";
  const words = slide.headline.split(" ");
  const layout = LAYOUTS[slide.items.length] ?? LAYOUTS[1];
  // Text pieces come in after the headline's last word.
  const afterWords = words.length * 70 + 250;

  return (
    <div
      role="group"
      aria-roledescription="slide"
      aria-label={`${position + 1} of ${total}`}
      aria-hidden={!active}
      inert={!active}
      className={`hero-slide relative [grid-area:1/1] grid transition-[opacity,visibility,scale] duration-700 ease-[var(--ease-out-soft)] md:min-h-[460px] md:grid-cols-2 ${
        active ? "is-active visible scale-100 opacity-100" : "invisible scale-[1.015] opacity-0"
      }`}
    >
      {/* Text (leaves room at the bottom for the controls on desktop) */}
      <div className="order-2 flex flex-col justify-center px-5 pt-2 pb-4 sm:px-8 md:order-1 md:px-10 md:pt-10 md:pb-24 lg:px-12">
        <p
          className={`hero-rise text-[13px] font-semibold tracking-[0.14em] uppercase ${dark ? "text-lime" : "text-primary"}`}
          style={vars({ "--delay": "80ms" })}
        >
          {category?.short ?? "Featured"} / {slide.items[0].condition}
        </p>

        <p
          aria-label={slide.headline}
          className={`mt-4 font-display text-[30px] leading-[1.06] font-bold tracking-[-0.01em] text-balance sm:text-[40px] lg:text-[52px] ${
            dark ? "text-white" : "text-foreground"
          }`}
        >
          {words.map((word, i) => (
            <span key={i} aria-hidden="true">
              <span className="hero-word inline-block" style={vars({ "--delay": `${150 + i * 70}ms` })}>
                {word}
              </span>{" "}
            </span>
          ))}
        </p>

        <p
          className={`hero-rise mt-3 max-w-md text-[15px] sm:text-[17px] ${dark ? "text-white/75" : "text-foreground/70"}`}
          style={vars({ "--delay": `${afterWords}ms` })}
        >
          {slide.text}
        </p>

        <div
          className="hero-rise mt-6 flex flex-wrap items-center gap-x-5 gap-y-3"
          style={vars({ "--delay": `${afterWords + 120}ms` })}
        >
          {category && (
            <Link
              href={`/category/${category.slug}`}
              className={`group relative inline-flex min-h-12 items-center gap-2 rounded-full px-6 text-[15px] font-semibold transition-[background-color,translate,box-shadow] duration-200 hover:-translate-y-0.5 ${
                dark
                  ? "bg-lime text-ink shadow-[0_10px_30px_-10px_rgb(110_214_83/0.7)] hover:bg-[#82e06a]"
                  : "bg-primary text-white shadow-[0_10px_30px_-12px_rgb(31_122_31/0.7)] hover:bg-primary-hover"
              }`}
            >
              Shop {category.short}
              <ArrowRight aria-hidden="true" className="size-4 transition-transform duration-200 group-hover:translate-x-1" />
            </Link>
          )}
          {slide.from !== null && (
            <p className={`text-[15px] ${dark ? "text-white/70" : "text-foreground/70"}`}>
              From{" "}
              <span className={`text-[22px] font-bold tabular-nums ${dark ? "text-white" : "text-foreground"}`}>
                {formatPrice(slide.from)}
              </span>
            </p>
          )}
        </div>
      </div>

      {/* Collage: product cards that fly in, float and follow the mouse */}
      <div className="relative order-1 aspect-[4/3] sm:aspect-[16/10] md:order-2 md:aspect-auto">
        {slide.items.map((product, i) => {
          const spot = layout[i];
          return (
            <div
              key={product.slug}
              className="absolute"
              style={{ left: spot.left, top: spot.top, width: spot.width, zIndex: i === 0 ? 1 : 2 + i }}
            >
              <div className="hero-parallax" style={vars({ "--depth": spot.depth })}>
                <div
                  className="hero-card"
                  style={vars({ "--tilt": `${spot.tilt}deg`, "--delay": `${200 + i * 160}ms` })}
                >
                  <div className="hero-float" style={vars({ "--float-delay": `${-i * 1.7}s`, "--float-time": `${6 + i}s` })}>
                    <Link
                      href={`/product/${product.slug}`}
                      // overflow-hidden keeps the zoomed photo's white corners inside the rounded card.
                      className="group block overflow-hidden rounded-[22px] bg-white p-[7%] shadow-[0_30px_60px_-24px_rgb(10_11_13/0.55),0_6px_16px_-6px_rgb(10_11_13/0.2)] ring-1 ring-black/5 transition-[scale,box-shadow] duration-300 hover:scale-[1.008] sm:rounded-[28px]"
                    >
                      <span className="relative block aspect-square">
                        <Image
                          src={product.image.src}
                          alt={product.name}
                          fill
                          priority={position === 0 && i === 0}
                          sizes={i === 0 ? "(min-width: 768px) 30vw, 55vw" : "(min-width: 768px) 18vw, 35vw"}
                          // Manufacturer photos carry wide white margins: scale up a little.
                          className="scale-110 object-contain transition-transform duration-500 group-hover:scale-[1.115]"
                        />
                      </span>
                      <span className="absolute bottom-[6%] left-[6%] rounded-full bg-ink px-2.5 py-1 text-[12px] font-bold text-white tabular-nums shadow-md sm:text-[13px]">
                        {formatPrice(product.price)}
                      </span>
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
