// Data-access layer. The rest of the app talks ONLY to these functions and
// never imports the raw dataset directly. Every function returns a Promise so
// that a future swap to a real network source (DWS RQIS, Copernicus/Sentinel)
// requires changing only this file — callers already `await` the result.
//
// To swap sources later: keep these signatures, replace the bodies with fetch()
// calls, and normalise the response into the same { LAKES, METRIC } shape.

import { LAKES, METRIC } from "./data/lakes.js";

// Simulate network latency so the UI is built to handle async from day one.
const LATENCY_MS = 150;

function delay(value, ms = LATENCY_MS) {
  return new Promise((resolve) => setTimeout(() => resolve(value), ms));
}

/** Metadata about the metric we visualise (label + unit). */
export async function getMetric() {
  return delay(METRIC);
}

/** All lakes with their current reading. Coordinates + latest value only. */
export async function getLakes() {
  const summary = LAKES.map(({ history, ...lake }) => lake);
  return delay(summary);
}

/**
 * Full historic time-series for one lake, oldest → newest.
 * @param {string} id - lake id, e.g. "hartbeespoort"
 * @returns {Promise<Array<{date: string, value: number}>>}
 * @throws if the id is unknown
 */
export async function getLakeHistory(id) {
  const lake = LAKES.find((l) => l.id === id);
  if (!lake) {
    throw new Error(`Unknown lake id: "${id}"`);
  }
  return delay(lake.history);
}
