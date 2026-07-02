// App entry point. Leaflet is loaded globally as `L` via the <script> tag in
// index.html (it is not an ES module), so we reference `window.L` here.

import { getLakes, getLakeHistory, getMetric } from "./dataSource.js";
import { classify, RISK_LEVELS } from "./risk.js";
import { renderHistoryChart } from "./chart.js";
import { setupSearch } from "./search.js";

const SOUTH_AFRICA_CENTER = [-29.0, 25.0];
const DEFAULT_ZOOM = 6;

// Roughly bound the view to South Africa so the map can't drift off to sea.
const SA_BOUNDS = L.latLngBounds(
  [-35.5, 15.5], // south-west
  [-21.5, 33.5], // north-east
);

function initMap() {
  const map = L.map("map", {
    center: SOUTH_AFRICA_CENTER,
    zoom: DEFAULT_ZOOM,
    minZoom: 5,
    maxBounds: SA_BOUNDS,
    maxBoundsViscosity: 0.8, // gently resist panning outside the bounds
  });

  // CARTO Positron: a muted, low-saturation basemap so coloured risk pins pop.
  L.tileLayer(
    "https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png",
    {
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>',
      subdomains: "abcd",
      maxZoom: 19,
    },
  ).addTo(map);

  return map;
}

/** Build the popup DOM for a lake. Returns the root element + its canvas. */
function buildPopup(lake, metric, level) {
  const el = L.DomUtil.create("div", "popup");
  el.innerHTML = `
    <div class="popup-head">
      <span class="popup-title"></span>
      <span class="badge" style="background:${level.color}">${level.label}</span>
    </div>
    <div class="popup-sub"></div>
    <div class="popup-reading">
      <span class="popup-value">${lake.chlorophyllA}</span> ${metric.unit}
    </div>
    <canvas class="popup-chart" width="280" height="150"></canvas>
    <div class="popup-status">Loading history…</div>
    <div class="popup-updated">Snapshot: ${lake.lastUpdated}</div>`;
  // Set trusted-but-user-facing text via textContent, not innerHTML.
  el.querySelector(".popup-title").textContent = lake.name;
  el.querySelector(".popup-sub").textContent = lake.province;
  return { el, canvas: el.querySelector(".popup-chart") };
}

/** Build one colour-coded circle marker for a lake, with a lazy-chart popup. */
function makeMarker(lake, metric) {
  const level = classify(lake.chlorophyllA);
  const marker = L.circleMarker([lake.lat, lake.lng], {
    radius: 9,
    fillColor: level.color,
    fillOpacity: 0.9,
    color: "#ffffff", // white ring so pins pop on the pale basemap
    weight: 2,
  });

  marker.bindTooltip(lake.name); // hover = name only; detail lives in the popup

  const { el, canvas } = buildPopup(lake, metric, level);
  marker.bindPopup(el, { maxWidth: 320, minWidth: 300 });
  // Stash what the popup handlers need; chart is created on open, destroyed on close.
  marker.lake = lake;
  marker.chartCanvas = canvas;
  marker.chart = null;
  return marker;
}

/** A small always-present legend: identity is never colour-only. */
function addLegend(map, metric) {
  const legend = L.control({ position: "bottomright" });
  legend.onAdd = () => {
    const div = L.DomUtil.create("div", "legend");
    const rows = RISK_LEVELS.map(
      (lvl) =>
        `<div class="legend-row">
           <span class="legend-swatch" style="background:${lvl.color}"></span>
           ${lvl.label}
         </div>`,
    ).join("");
    div.innerHTML = `<strong>${metric.label} risk</strong>${rows}`;
    return div;
  };
  legend.addTo(map);
}

/** Lazily fetch history and draw the chart when a popup opens. */
async function handlePopupOpen(marker, metric) {
  if (marker.chart) return; // already drawn this session
  const status = marker.getPopup().getElement().querySelector(".popup-status");
  try {
    const history = await getLakeHistory(marker.lake.id);
    marker.chart = renderHistoryChart(marker.chartCanvas, history, metric);
    status.remove();
  } catch (err) {
    console.error(`History load failed for ${marker.lake.id}:`, err);
    if (status) status.textContent = "Could not load history.";
  }
}

/** Destroy the chart on close so canvases don't accumulate as popups cycle. */
function handlePopupClose(marker) {
  if (marker.chart) {
    marker.chart.destroy();
    marker.chart = null;
  }
}

async function renderLakes(map) {
  const [lakes, metric] = await Promise.all([getLakes(), getMetric()]);
  const entries = lakes.map((lake) => {
    const marker = makeMarker(lake, metric).addTo(map);
    return { lake, marker };
  });
  addLegend(map, metric);
  setupSearch(map, entries);

  map.on("popupopen", (e) => {
    const marker = e.popup._source;
    if (marker?.lake) handlePopupOpen(marker, metric);
  });
  map.on("popupclose", (e) => {
    const marker = e.popup._source;
    if (marker?.lake) handlePopupClose(marker);
  });
}

const map = initMap();
renderLakes(map).catch((err) => console.error("Failed to render lakes:", err));
