import {
  ArcElement, BarController, BarElement, CategoryScale, Chart, DoughnutController,
  Filler, Legend, LinearScale, LineController, LineElement, PointElement, Tooltip,
} from 'chart.js';

Chart.register(
  ArcElement, BarController, BarElement, CategoryScale, DoughnutController,
  Filler, Legend, LinearScale, LineController, LineElement, PointElement, Tooltip,
);
Chart.defaults.font.family = 'Plus Jakarta Sans Variable, system-ui, sans-serif';

const charts = new Map();

export function destroyAllCharts() {
  for (const chart of charts.values()) chart.destroy();
  charts.clear();
}

export function mountChart(canvasId, config) {
  const canvas = document.getElementById(canvasId);
  if (!canvas) return;
  charts.get(canvasId)?.destroy();
  charts.set(canvasId, new Chart(canvas, config));
}
