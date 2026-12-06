import * as d3 from "d3";

const nl = d3.formatLocale({ decimal: ",", thousands: ".", grouping: [3], currency: ["€", ""] });
export const fmt1 = nl.format(".1f");
export const fmt2 = nl.format(".2f");
export const fmtPct = (v) => (v == null ? "–" : `${fmt1(v)}%`);
export const fmtCI = (lo, hi) => (lo == null || hi == null ? "" : `95%-interval ${fmt1(lo)}–${fmt1(hi)}`);
export const fmtInt = nl.format(",.0f");

export const MUTED = "#8a8f98";
export const TOTAL = "#33363b";
// Colours for sectors the user follows (Tableau 10).
export const SERIES = ["#4e79a7", "#f28e2b", "#59a14f", "#b07aa1", "#76b7b2", "#edc948", "#9c755f", "#ff9da7"];

export function mean(values) {
  const v = values.filter((x) => x != null);
  return v.length ? d3.mean(v) : null;
}
