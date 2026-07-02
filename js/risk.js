// Risk classification — pure domain logic, no rendering. Kept separate so the
// thresholds are testable in isolation and readable in one place.
//
// Metric: chlorophyll-a (µg/L), the standard proxy for algal biomass.
// Boundaries follow chlorophyll-a trophic-status and WHO recreational-water
// conventions: ~10 µg/L is the meso/eutrophic boundary; ~50 µg/L is where the
// WHO recreational cyanobacteria alert escalates.
//
// Colours are the data-viz skill's reserved STATUS palette (never themed):
// good / warning / critical. `warning` is sub-3:1 on a light surface, so risk
// is never conveyed by colour alone — every marker has a ring, a text label,
// and there is a legend.

export const THRESHOLDS = {
  moderate: 10, // value >= 10 and < 50  → moderate
  high: 50, //     value >= 50           → high
};

// Ordered low → high. `id` doubles as a CSS-safe class hook.
export const RISK_LEVELS = [
  { id: "low", label: "Low", color: "#0ca30c" },
  { id: "moderate", label: "Moderate", color: "#fab219" },
  { id: "high", label: "High", color: "#d03b3b" },
];

const BY_ID = Object.fromEntries(RISK_LEVELS.map((lvl) => [lvl.id, lvl]));

/**
 * Classify a chlorophyll-a reading into a risk level.
 * @param {number} value - chlorophyll-a in µg/L
 * @returns {{id: string, label: string, color: string}}
 */
export function classify(value) {
  if (typeof value !== "number" || Number.isNaN(value)) {
    throw new TypeError(`classify() expects a number, got: ${value}`);
  }
  if (value >= THRESHOLDS.high) return BY_ID.high;
  if (value >= THRESHOLDS.moderate) return BY_ID.moderate;
  return BY_ID.low;
}
