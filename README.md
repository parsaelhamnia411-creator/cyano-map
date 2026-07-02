# CYMap — South African Lake Algal-Risk Map

An interactive map that visualises **algal / cyanobacteria risk** for major South
African dams, using **chlorophyll-a concentration (µg/L)** as the risk proxy —
the same metric satellite-based monitors like CyanoLakes derive from imagery.

Each dam is a colour-coded pin (green / amber / red). Click one to see its
current reading and a 12-month time-series with the risk thresholds drawn in.
A search box flies you to any dam.

![Green/amber/red pins over South African dams with a legend and a popup chart.](docs/screenshot.png)

> _Add a screenshot at `docs/screenshot.png`, or delete the line above._

---

## Quick start

No build step, no `npm install` — it's static files. You only need a local web
server (ES modules will **not** load over `file://`).

```bash
cd CYMap
python -m http.server 8000
# then open http://localhost:8000
```

Any static server works (`npx serve`, VS Code Live Server, etc.); Python 3 is
just the zero-dependency default.

---

## What you can do

- **Read risk at a glance** — pins are green (Low), amber (Moderate), or red
  (High) by current chlorophyll-a.
- **Inspect a dam** — click a pin for its reading, a risk badge, and a monthly
  chlorophyll-a chart. Dashed guide lines mark the Moderate (10) and High (50)
  thresholds, so you can see when the dam crossed a band.
- **Search** — type a dam or province name; selecting a result flies the map
  there and opens its popup.

---

## Architecture

Plain ES modules loaded by `index.html`. Leaflet and Chart.js are loaded as
globals from a CDN; everything else is a local module.

```
index.html            Page shell; loads Leaflet + Chart.js (CDN) then js/app.js
css/styles.css        Layout, legend, popup, and search styling
js/
  data/lakes.js       Curated dataset: 10 dams with coords + monthly history
  dataSource.js       Async data-access layer (the ONLY module that touches data)
  risk.js             Pure classify(value) + thresholds + status palette
  chart.js            Chart.js time-series with threshold guide lines
  search.js           Location search over the dataset (reuses markers)
  app.js              Entry point: builds the map, pins, legend, popups, search
```

**Data flow**

```
lakes.js ──▶ dataSource.js ──▶ app.js ──▶ Leaflet markers
                    │                          │  (on click)
                    └── getLakeHistory(id) ────┴──▶ chart.js  (lazy)
```

### Design decisions worth knowing

- **Vanilla JS, no framework.** One map view with limited shared state doesn't
  justify React's build tooling or re-render model — and Leaflet/Chart.js are
  imperative libraries a framework would only wrap. Vanilla keeps the whole app
  inspectable with no compile step.
- **The data layer is an interface.** Nothing outside `dataSource.js` imports
  the raw dataset, and every function returns a **Promise** even though the data
  is local. Committing to async up front means swapping in a real network source
  (see below) changes only that one file — callers already `await`. Sync → async
  is a breaking change you can't make later without touching every caller.
- **Risk logic is pure and isolated.** `classify()` has no Leaflet/DOM
  dependency, so the domain rules live in one readable, testable place.
- **Charts are lazy and disposable.** A dam's history is fetched only when its
  popup opens, and the Chart.js instance is destroyed on close — the map stays
  light and canvases don't leak as popups cycle.
- **Muted basemap on purpose.** CARTO Positron is low-saturation so the coloured
  risk pins are the visual focus, not competing with map detail.

---

## Why this data source?

The app ships with a **curated local dataset** (`js/data/lakes.js`) — real,
published trophic-status values for each dam, structured for the app with a
monthly history. This was a deliberate choice among three real options:

| Option | Pro | Con |
|---|---|---|
| **Curated local JSON** _(chosen)_ | Always works — no CORS, keys, or rate limits. Lets the project focus on the visualisation. | Not live; a snapshot. |
| **DWS RQIS in-situ data** | Genuine SA government ground-truth for these exact dams. | Distributed as downloadable CSV/Excel, not a clean live API; needs parsing; can lag. |
| **Copernicus / Sentinel satellite** | Closest to what CyanoLakes does. | Heavy: band math (NDCI/MCI), cloud masking, OAuth, many requests — a project on its own. |

Because the data layer is an interface, **either live source can be added later
by editing only `dataSource.js`** — normalise its response into the same
`{ id, name, lat, lng, chlorophyllA, history }` shape and every caller keeps
working.

> **Data disclaimer:** values are a representative snapshot for demonstration,
> not a live feed, and coordinates are approximate. They reflect each dam's
> documented status (e.g. Hartbeespoort is chronically hypertrophic;
> Theewaterskloof is a clean supply dam), but should not be used operationally.

---

## Why these thresholds?

The metric is **chlorophyll-a (µg/L)**, the standard proxy for algal biomass.
Boundaries follow chlorophyll-a trophic-status conventions and WHO
recreational-water guidance:

| Level | Chlorophyll-a | Meaning |
|---|---|---|
| 🟢 **Low** | `< 10 µg/L` | Oligo-/mesotrophic; low algal biomass |
| 🟡 **Moderate** | `10 – 50 µg/L` | Eutrophic; elevated biomass |
| 🔴 **High** | `≥ 50 µg/L` | Hyper-eutrophic; significant cyanobacteria risk |

- **~10 µg/L** is the meso-/eutrophic boundary — the point where enrichment
  becomes visible.
- **~50 µg/L** aligns with the WHO recreational alert level where cyanobacteria
  risk escalates.

Boundaries are inclusive at the lower bound (`>=`) and live in one object in
`risk.js`, so they're easy to audit or adjust.

### Colours

The green/amber/red scheme uses a **reserved status palette** (`good` `#0ca30c`,
`warning` `#fab219`, `critical` `#d03b3b`), not arbitrary picks. Because the
amber sits below 3:1 contrast on a light surface, risk is **never conveyed by
colour alone**: every pin has a white ring, every popup shows a text level
badge, and there's a persistent legend.

---

## Possible extensions

- Swap `dataSource.js` to a live source (DWS RQIS or a Sentinel/NDCI pipeline).
- Replace dataset-only search with a geocoder (e.g. Nominatim) behind the same
  select-handler.
- Add a date slider to scrub the map's colours through the historic series.
- Unit tests for `classify()` (pure function — trivial to test).

---

## Credits

- [Leaflet](https://leafletjs.com/) — map rendering
- [Chart.js](https://www.chartjs.org/) — time-series charts
- Basemap © [OpenStreetMap](https://www.openstreetmap.org/copyright)
  contributors © [CARTO](https://carto.com/attributions)
