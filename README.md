# NorthStar Analytics — Executive KPI Dashboard

A single-page React + TypeScript dashboard built for NorthStar Analytics' CFO office. Seven KPIs are derived from a flat CSV at runtime; clicking any card opens a full drill-down with a time series, dimension breakdowns, and QoQ/YoY growth tables.

Project Live - https://northstar-dashboard-4n5804uid-aryandixits-projects.vercel.app/
---

## Quick Start

```bash
npm install
npm run dev      # → http://localhost:5173
npm test         # runs vitest
npm run build    # production build → dist/
```

Node ≥ 18 required.

---

## Project Structure

```
src/
├── __tests__/
│   ├── kpiEngine.test.ts     # Unit tests for all 7 KPI computations
│   └── formatters.test.ts    # Unit tests for formatters
├── data/
│   ├── kpiEngine.ts          # Pure data layer — zero React imports
│   └── loader.ts             # CSV fetch + PapaParse → typed RawRow[]
├── hooks/
│   └── useKpiData.ts         # Loads CSV, memoises index + cards
├── utils/
│   └── formatters.ts         # Centralised number/currency/percent formatting
├── types/
│   └── index.ts              # Shared TypeScript interfaces
├── components/
│   ├── ui/
│   │   ├── DeltaBadge.tsx    # Colour-coded delta indicator
│   │   └── Sparkline.tsx     # Mini trend chart
│   └── kpi/
│       ├── KpiGrid.tsx       # Responsive 7-card grid
│       ├── KpiCardItem.tsx   # Individual KPI card
│       └── DrillDownPanel.tsx # Full drill-down view
├── pages/
│   └── DashboardPage.tsx     # Top-level page with view routing
└── index.css                 # Full design-system (CSS variables + all styles)
```

---

## Architectural Choices

### Strict data / presentation separation

`kpiEngine.ts` is pure TypeScript — no React, no DOM. It exports:

| Function | Role |
|---|---|
| `buildIndex(rows)` | Single O(n) pass → nested `Map<KPI, Map<quarterKey, rows[]>>` |
| `deriveKpiCards(idx)` | Derives all 7 KPI cards for the grid |
| `deriveDrillDown(kpi, idx)` | Full drill-down payload for one KPI |

All business logic is independently unit-testable without mounting a component.

### Why Recharts

Full TypeScript types, composable chart primitives, and a smaller bundle than ECharts for this scope.

### Why PapaParse

Battle-tested CSV parser; handles edge cases (quoted commas, BOM). Zero config needed with header mode.

### Why Vite + vitest

Sub-300ms dev server start. vitest shares Vite's transform pipeline so tests run in the same TS environment as the app — no separate Jest/Babel config.

### Styling: plain CSS with custom properties

No CSS-in-JS overhead. All tokens in `:root`, all component styles in named class selectors. Zero runtime computation, easy to theme, fully inspectable in DevTools.

### Navigation: view-state over routing

With only two views, a single `selectedKpi: KpiName | null` state is simpler than a router. Adding React Router would be a two-line change.

---

## KPI Computation Notes

| KPI | Computation |
|---|---|
| Bookings / Open Pipeline / IQC Pipeline / Renewal Bookings | `SUM(KPI_VALUE)` |
| Average Deal Size | `SUM / COUNT(DISTINCT OPPORTUNITY_ID)` |
| New Logos | `COUNT(DISTINCT ACCOUNT_ID)` where `NEW_LOGO_FLAG = 'Y'` |
| Win Rate by Value | `SUM(Bookings) / SUM(Atbats)` — cross-KPI ratio |

All percent-delta calculations guard against zero denominators: `safePct(n, 0) → 0`.

---

## With More Time

1. **URL-based routing** — encode selected KPI in the URL for shareable drill-down links and back-button support.
2. **Grid-level dimension filters** — a Theater/Segment/Product filter that re-scopes all 7 cards at once.
3. **Full screen-reader audit** — keyboard basics are in place; a VoiceOver walkthrough would surface gaps in chart tooltip flow.
4. **Web Worker** — move CSV parsing + indexing off the main thread for datasets > 100k rows.
5. **Code-split drill-down** — `React.lazy` on `DrillDownPanel` to trim the initial bundle.
6. **Error boundaries** — per-card boundaries so a single bad row doesn't blank the dashboard.
7. **Storybook** — document `KpiCardItem`, `DeltaBadge`, and `DrillDownPanel` in isolation.
8. **More coverage** — add `@testing-library/react` smoke tests for the drill-down render path.

---

## Design Notes

Dark-mode executive data console aesthetic. Key choices:

- **DM Serif Display** — editorial authority for headings.
- **DM Mono** — monospaced numerics so values don't reflow on update.
- **Sora** — geometric UI labels readable at 11px.
- CSS noise texture on `body` — depth without an image request.
- Gradient top-border on card hover — subtle branded accent confirming interactivity.
