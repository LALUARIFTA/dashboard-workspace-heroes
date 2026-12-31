# Heroes Workspace Dashboard

Dibuat oleh [Lalu Arif Trasna Ashari](https://github.com/LALUARIFTA) · [Portofolio](https://porto.laluarif.site/)

A responsive dashboard template for tracking projects, revenue, invoices, clients, team performance, and meetings. No sign-in, backend, or API keys required.

**[Open the live demo](https://laluarifta.github.io/dashboard-workspace-heroes/)**

## Preview

[![Heroes Workspace dashboard with a revenue chart, project status gauge, and team performance cards](docs/preview/dashboard.png)](https://laluarifta.github.io/dashboard-workspace-heroes/)

## Run locally

Requires Node.js 22.12 or newer. Install dependencies and start the dev server:

```sh
npm ci
npm run dev
```

To serve the production build locally:

```sh
npm run build
npm run preview
```

The demo uses sample data. Changes stay in this browser's local storage; use **Reset Demo Data** to restore the original workspace. Invoices, plans, and meetings are examples, not payment or conferencing integrations. Profile photos are served by Unsplash, with initials as a fallback.

## Project structure

```text
.github/workflows/  GitHub Pages deployment
docs/preview/       README screenshot
public/             Static site assets
src/
  data/             Sample records and entity definitions
  styles/           Tailwind entry point and dashboard styles
  ui/               Chart, icon, and formatting helpers
  views/            Dashboard and shared table templates
  main.js           Navigation, state, forms, and interactions
index.html          HTML shell and frontend entry point
```

Update `src/data/demo.js` to replace the sample records and `tailwind.config.cjs` to change the brand colors. The build compiles Tailwind and bundles Chart.js, Lucide icons, and Plus Jakarta Sans; there are no runtime CDN scripts.

## Deploy your copy

1. Use **Use this template** or fork this repository.
2. In **Settings → Pages**, set **Source** to **GitHub Actions**.
3. Run **Deploy to GitHub Pages** from the **Actions** tab. Later pushes to `main` deploy automatically. The workflow publishes `dist/`, which can also be uploaded to any static host.
