// Time-series chart for a lake's chlorophyll-a history. Chart.js is loaded
// globally as `Chart` via a <script> tag in index.html.
//
// Data-viz choices (see the dataviz skill): a single series carries NO legend —
// the title names it. Instead of a legend we draw dashed threshold reference
// lines at the Moderate/High boundaries in the reserved status colours, so the
// reader can see when a dam crossed into a higher risk band. Grid and axes are
// recessive; the line is 2px; points are small and grow on hover.

import { THRESHOLDS } from "./risk.js";

const COLORS = {
  line: "#2a78d6", // categorical slot 1 (blue) — stable, not tied to risk rank
  grid: "#e1e0d9",
  axis: "#c3c2b7",
  tick: "#898781",
  moderate: "#fab219",
  high: "#d03b3b",
};

const MONTHS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

// "2026-01" -> "Jan '26"
function formatMonth(label) {
  const [year, month] = label.split("-");
  return `${MONTHS[Number(month) - 1]} '${year.slice(2)}`;
}

// Dashed horizontal guides at the risk boundaries, drawn over the line.
function thresholdLinesPlugin() {
  return {
    id: "thresholdLines",
    afterDatasetsDraw(chart) {
      const { ctx, chartArea, scales } = chart;
      const yScale = scales.y;
      const guides = [
        { value: THRESHOLDS.moderate, color: COLORS.moderate, label: "Moderate" },
        { value: THRESHOLDS.high, color: COLORS.high, label: "High" },
      ];
      ctx.save();
      ctx.setLineDash([4, 4]);
      ctx.lineWidth = 1;
      ctx.font = "10px system-ui, sans-serif";
      ctx.textAlign = "right";
      ctx.textBaseline = "bottom";
      for (const g of guides) {
        if (g.value < yScale.min || g.value > yScale.max) continue;
        const y = yScale.getPixelForValue(g.value);
        ctx.strokeStyle = g.color;
        ctx.beginPath();
        ctx.moveTo(chartArea.left, y);
        ctx.lineTo(chartArea.right, y);
        ctx.stroke();
        ctx.fillStyle = g.color;
        ctx.fillText(g.label, chartArea.right - 2, y - 2);
      }
      ctx.restore();
    },
  };
}

/**
 * Render a chlorophyll-a time-series into a canvas.
 * @param {HTMLCanvasElement} canvas
 * @param {Array<{date: string, value: number}>} history - oldest → newest
 * @param {{label: string, unit: string}} metric
 * @returns {Chart} the Chart.js instance (destroy it when the popup closes)
 */
export function renderHistoryChart(canvas, history, metric) {
  return new Chart(canvas, {
    type: "line",
    data: {
      labels: history.map((h) => formatMonth(h.date)),
      datasets: [
        {
          data: history.map((h) => h.value),
          borderColor: COLORS.line,
          backgroundColor: COLORS.line,
          borderWidth: 2,
          pointRadius: 2,
          pointHoverRadius: 5,
          tension: 0.25,
          fill: false,
        },
      ],
    },
    options: {
      responsive: false,
      animation: false,
      interaction: { mode: "index", intersect: false },
      plugins: {
        legend: { display: false },
        title: {
          display: true,
          text: `${metric.label} (${metric.unit})`,
          align: "start",
          color: COLORS.tick,
          font: { size: 11, weight: "normal" },
        },
        tooltip: {
          callbacks: {
            label: (ctx) => `${ctx.parsed.y} ${metric.unit}`,
          },
        },
      },
      scales: {
        x: {
          grid: { display: false },
          border: { color: COLORS.axis },
          ticks: {
            color: COLORS.tick,
            font: { size: 9 },
            maxRotation: 0,
            autoSkip: true,
            autoSkipPadding: 8,
          },
        },
        y: {
          beginAtZero: true,
          grid: { color: COLORS.grid },
          border: { display: false },
          ticks: { color: COLORS.tick, font: { size: 9 } },
        },
      },
    },
    plugins: [thresholdLinesPlugin()],
  });
}
