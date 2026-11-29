"use client";

import { useSyncExternalStore } from "react";
import { preload } from "react-dom";

/**
 * Real review averages for product cards, fetched once per page load from
 * /api/reviews/stats and shared by every card.
 */
type Stats = Record<string, [average: number, count: number]>;

const STATS_URL = "/api/reviews/stats";

/**
 * Call while rendering a card: the server-rendered HTML then carries a <link rel="preload">, so
 * the browser fetches the stats alongside the page instead of after the JavaScript has loaded.
 * crossOrigin "anonymous" matches the credentials mode of the plain fetch() below, so the
 * browser reuses the preloaded response.
 */
export function preloadReviewStats() {
  preload(STATS_URL, { as: "fetch", crossOrigin: "anonymous" });
}

let stats: Stats | null = null;
let loading = false;
const listeners = new Set<() => void>();

function load() {
  if (loading || stats) return;
  loading = true;
  fetch(STATS_URL)
    .then((res) => (res.ok ? res.json() : {}))
    .catch(() => ({}))
    .then((data: Stats) => {
      stats = data;
      listeners.forEach((listener) => listener());
    });
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  load();
  return () => listeners.delete(listener);
}

/** [average, count] for a product, or null while loading / when it has no reviews. */
export function useReviewStats(slug: string): [number, number] | null {
  return useSyncExternalStore(
    subscribe,
    () => stats?.[slug] ?? null,
    () => null,
  );
}
