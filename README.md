# Ledgerly

**A private, offline-first expense tracker that runs entirely in your browser.**

Ledgerly records daily expenses, tracks a monthly budget and turns your spending into clear monthly insights. It has no account, no server and no cloud: every record is stored on your device in IndexedDB. After the first visit it works with no network connection at all. It can be installed as an app on desktop and mobile.

![Ledgerly dashboard in dark mode](screenshots/dashboard-desktop-dark.png)

> Built with React, TypeScript, Vite, Dexie (IndexedDB) and Workbox. 214 automated tests. Every page scores 90+ median on mobile Lighthouse in all four categories (measured locally, see [Performance](#performance-and-lighthouse-results)).

---

## Contents

- [Screenshots](#screenshots)
- [Key features](#key-features)
- [Technology stack](#technology-stack)
- [Architecture overview](#architecture-overview)
- [Folder structure](#folder-structure)
- [How offline functionality works](#how-offline-functionality-works)
- [Getting started](#getting-started)
- [Development commands](#development-commands)
- [Testing](#testing)
- [Production build](#production-build)
- [Data privacy and local storage](#data-privacy-and-local-storage)
- [Installing Ledgerly as an app](#installing-ledgerly-as-an-app)
- [Performance and Lighthouse results](#performance-and-lighthouse-results)
- [Known limitations](#known-limitations)
- [Deploying to Vercel](#deploying-to-vercel)
- [Future improvements](#future-improvements)
- [License](#license)

---

## Screenshots

The screenshots below were taken from the production build with fictional demo data.

| Dashboard (light) | Expenses |
|---|---|
| ![Dashboard in light mode](screenshots/dashboard-desktop-light.png) | ![Expenses grouped by day](screenshots/expenses-desktop.png) |

| Insights | Settings |
|---|---|
| ![Insights with category donut and daily bar chart](screenshots/insights-desktop.png) | ![Settings: theme, currency, data tools, categories and storage](screenshots/settings-desktop.png) |

<p align="center">
  <img src="screenshots/dashboard-mobile.png" alt="Dashboard on a 390 px wide phone with the bottom navigation" width="300" />
  <br /><em>Mobile layout with bottom navigation (390 px wide)</em>
</p>

---

## Key features

**Expenses**
- Add, edit and delete expenses with an amount, category, date and optional note (up to 120 characters).
- Expenses are grouped by day with daily totals, and you can browse them month by month.
- You can search notes, categories and amounts, either within the month or across all months, and filter by category.
- Large histories stay responsive: the list renders 100 rows at a time behind a "Show more" button, and it never splits a day.

**Budgets and insights**
- Set a monthly budget for every month, or override it for a specific month. The budget card shows progress, what's left, a warning near the limit and a month-end projection.
- The Dashboard shows the month's total, the daily average, the change from the previous month, a daily spending chart, the top categories and recent transactions.
- The Insights page has a category donut, a daily bar chart and month-over-month comparison for any month.
- Every chart has an accessible "View as table" alternative.

**Categories and currency**
- 8 default categories. You can create, rename, recolour and re-icon categories, and delete them. When a category is deleted, its expenses are moved to a category you choose, so no expense is left orphaned.
- 8 display currencies: INR (default), USD, EUR, GBP, AED, SGD, AUD and CAD. Changing the currency changes the symbol and formatting only; it doesn't convert amounts.

**Your data**
- **JSON backup:** a complete backup of expenses, categories, budgets and currency, which can be restored on any device.
- **CSV export:** expenses only, for Excel or Google Sheets. Cells are protected against spreadsheet formula injection.
- **Import:** from a Ledgerly JSON backup or any CSV file with `date`, `amount` and `category` columns (`note` is optional).
  - You see a preview before anything changes.
  - Choose **Merge**, which skips duplicates, or **Replace**.
  - Limits: 5 MB and 50,000 rows.
- A backup reminder appears every 30 days and can be snoozed for 7 days.
- A storage panel shows the space used and lets you ask the browser to keep your data persistently.

**App experience**
- Works fully offline after the first visit, and can be installed as a PWA with an "Add expense" home-screen shortcut.
- When an update is available you choose when to reload, so it never interrupts an edit in progress.
- Offline and back-online notices appear automatically.
- Light, dark and system themes; reduced-motion support; full keyboard and screen-reader support; responsive from 360 px phones to wide desktops.

---

## Technology stack

| Area | Technology |
|---|---|
| UI | React 19, TypeScript (strict) |
| Build | Vite 8 (Rolldown) |
| Styling | Tailwind CSS v4, Inter variable font (self-hosted) |
| Local database | IndexedDB via Dexie 4 and `dexie-react-hooks` (live queries) |
| Offline / PWA | `vite-plugin-pwa` (Workbox `generateSW`, precaching) |
| Routing | React Router (lazy route modules) |
| UI state | Zustand (theme, dialogs, toasts) |
| Charts | Recharts (lazy-loaded) |
| Icons | Lucide |
| Testing | Vitest with `fake-indexeddb` |
| Linting | Oxlint |

There is no backend, no authentication, no analytics and no paid service.

---

## Architecture overview

```
┌──────────────────────────── Browser ────────────────────────────┐
│                                                                 │
│   React UI (pages, components)                                  │
│        │  reads via live queries (useLiveQuery)                 │
│        │  writes via repository functions                       │
│        ▼                                                        │
│   src/db  ── Dexie ──►  IndexedDB "ledgerly"                    │
│                         expenses · categories · budgets · meta  │
│                                                                 │
│   src/lib  pure logic: money, dates, budgets, summaries,        │
│            filtering, CSV/JSON parsing, import planning         │
│                                                                 │
│   Zustand  UI-only state (theme, open dialogs, toasts)          │
│            theme preference persisted in localStorage           │
│                                                                 │
│   Service worker (Workbox)  precaches the whole app shell       │
└─────────────────────────────────────────────────────────────────┘
```

**Design decisions**

- **Money is stored as integers in minor units.** For example, ₹250.50 is stored as `25050`. This avoids floating-point rounding errors in totals.
- **IndexedDB is the single source of truth.** Pages subscribe to live queries, so a change made anywhere (a dialog, an import, another tab) updates every view automatically. There is no duplicated server state to keep in sync.
- **Business logic lives in `src/lib` as pure functions.** Budgets, summaries, filtering, CSV parsing and import planning have no React or database dependencies, which is why most of the 214 tests run without a browser.
- **Imports are planned before they're applied.** The file is parsed into a plan that lists new rows, duplicates, invalid rows and category changes. The user sees that plan, and it is then applied in a single transaction.
- **Pages render atomically.** Each page waits for all of its data, then renders in one pass behind a same-size skeleton. The result is zero layout shift (CLS 0.000 measured on every page).
- **Code is split by need:**
  - The Dashboard loads React, the router, Dexie and the app code.
  - The Expenses, Insights and Settings pages, the import/export code and Recharts are loaded lazily.
  - Charts below the fold mount only when they're scrolled near.

---

## Folder structure

```
.
├── public/                 Icons, favicon, robots.txt (copied to dist as-is)
├── screenshots/            README screenshots
├── src/
│   ├── components/
│   │   ├── budget/         Budget dialog and progress card
│   │   ├── charts/         Daily bar chart, category donut, lazy wrappers, data tables
│   │   ├── dashboard/      Stat cards, category breakdown, recent transactions
│   │   ├── data/           Import dialog, export tools, backup reminder
│   │   ├── expenses/       Expense form, dialog, list, row, search and filter bar
│   │   ├── layout/         App shell, sidebar, bottom navigation
│   │   ├── settings/       Theme, currency, categories, storage status
│   │   ├── system/         Database gate, offline banner, toasts, update prompt
│   │   └── ui/             Button, Dialog, Card, Field, Skeleton and other primitives
│   ├── db/                 Dexie schema, repositories, import/export, persistence
│   ├── hooks/              Data hooks, theme, online status, chart helpers
│   ├── lib/                Pure, tested logic (money, dates, budgets, CSV, import…)
│   ├── pages/              Dashboard, Expenses, Insights, Settings, 404, error
│   ├── store/              Zustand stores (settings, UI, toasts)
│   ├── types/              Domain types
│   ├── router.tsx          Routes (lazy page modules)
│   └── main.tsx            Entry point
├── index.html
├── vite.config.ts          Build, code splitting and PWA configuration
├── pwa-assets.config.ts    Icon generation (npm run generate-pwa-assets)
└── vercel.json             Vercel build settings, SPA rewrites, cache headers
```

---

## How offline functionality works

1. **First visit (online).** The page loads normally and registers a service worker. The service worker downloads and caches ("precaches") the whole app: HTML, JavaScript, CSS, fonts and icons. That's 30 files, about 1.15 MB uncompressed.
2. **Every visit after that.** The service worker serves the app from its cache, so it opens without the network, including deep links such as `/insights` and pages that are reloaded while offline.
3. **Your data never needed the network.** Expenses are read from and written to IndexedDB on the device, so adding, editing, deleting, searching, charting, exporting and importing all work offline.
4. **Updates.** When a new version is deployed, the service worker downloads it in the background and Ledgerly shows "Update available". The new version activates only when you click **Reload**. Your data is not touched by updates.

> **The app must be opened online at least once** in each browser before it can be used offline. Until the service worker has finished caching, there's nothing to load without a connection.

---

## Getting started

**Requirements:** Node.js 20.19+ or 22.12+ (required by Vite 8), and npm. Developed and tested on Node.js 26.

```powershell
git clone <your-repository-url> ledgerly
cd ledgerly
npm install
npm run dev
```

Open http://localhost:5173. No environment variables or API keys are needed.

> The service worker is only active in production builds. To test offline behaviour locally, use `npm run build` and then `npm run preview` (see [Production build](#production-build)).

---

## Development commands

| Command | What it does |
|---|---|
| `npm run dev` | Start the Vite dev server with hot reload |
| `npm run build` | Type-check, then build the production app into `dist/` |
| `npm run preview` | Serve the production build locally (http://localhost:4173) |
| `npm run typecheck` | Type-check the whole project with TypeScript |
| `npm run lint` | Lint with Oxlint |
| `npm test` | Run the test suite once |
| `npm run test:watch` | Run tests in watch mode |
| `npm run generate-pwa-assets` | Regenerate favicons and app icons from `public/logo.svg` |

---

## Testing

```powershell
npm test
```

The suite has **214 tests in 16 files**, and all of them pass. The tests cover:

- money parsing and formatting, and date helpers
- validation of expenses and categories
- budget progress and month-end projection
- monthly summaries and category breakdowns
- filtering, search and day grouping
- CSV parsing and export, including formula-injection protection
- JSON backup round-trips and import planning (merge and replace, duplicates, invalid rows)
- category deletion with reassignment
- storage-error handling
- theme resolution
- database behaviour, run against an in-memory IndexedDB (`fake-indexeddb`)

The project was also checked with scripted browser tests (Playwright, run outside this repository):

- every user flow, plus offline use and the service-worker update
- axe-core accessibility scans
- responsive layout at 360, 375, 390, 768, 1024 and 1440 px in both themes

These scripts aren't part of `npm test`.

Before committing, run all checks:

```powershell
npm run typecheck; if ($?) { npm run lint }; if ($?) { npm test }; if ($?) { npm run build }
```

---

## Production build

```powershell
npm run build
npm run preview
```

`npm run build` type-checks the project and writes static files to `dist/`. It produces:

- the hashed JavaScript and CSS in `dist/assets/`
- the service worker (`sw.js`) and the web app manifest (`manifest.webmanifest`)

`dist/` is a fully static site that any static host can serve, as long as unknown paths fall back to `index.html` (see [Deploying to Vercel](#deploying-to-vercel)).

**Measured output (production build):**

| What | Size (gzip) |
|---|---|
| Dashboard on first visit: 6 JavaScript files (React, router, Dexie, app code, Workbox registration, runtime) | ~162 kB |
| Recharts, loaded only when a chart is needed | ~101 kB |
| Each other page (Expenses, Insights, Settings), loaded on demand | 1–11 kB |
| CSS | ~8 kB |

No chunk exceeds Vite's 500 kB warning limit.

---

## Data privacy and local storage

- **All expense records are stored locally** in your browser's IndexedDB (database name `ledgerly`). Only the theme preference is kept separately, in `localStorage`.
- **There is no backend and no cloud synchronisation.** Nothing you enter is sent anywhere: the app makes no network requests for data, has no analytics and no account system.
- **Each browser has its own data.** Expenses added in Chrome on your laptop won't appear in Safari on your phone. To move data between devices, use a JSON backup.
- **Browser storage can be cleared.** Your data is deleted if you clear site data or browsing data, uninstall the browser, use a private window (data is discarded when it closes), or if the browser evicts it under storage pressure.
  - Ledgerly can ask the browser for **persistent storage** (Settings → Storage), which protects the data from automatic eviction. Browsers decide whether to grant it; they usually do for installed apps and frequently used sites.
  - Storage quotas vary by browser and free disk space. Settings shows the space used and the quota the browser reports.
- **Backups are your safety net.** Settings → Your data → **Download backup** saves a `.json` file containing every expense, category, budget and the currency. **Import file…** restores it on any device, with a preview, as either Merge or Replace. Ledgerly reminds you to back up every 30 days.

---

## Installing Ledgerly as an app

Ledgerly is a Progressive Web App: once installed, it opens in its own window, works offline and appears with your other apps.

| Platform | How to install |
|---|---|
| Chrome / Edge (desktop) | Click the install icon in the address bar, or menu → **Install Ledgerly** |
| Chrome (Android) | Menu (⋮) → **Add to home screen** / **Install app** |
| Safari (iOS / iPadOS) | Share button → **Add to Home Screen** |
| Safari (macOS Sonoma+) | File → **Add to Dock** |

On platforms that support app shortcuts, long-pressing the installed icon offers **Add expense**.

Installing doesn't copy your data anywhere. The installed app and the browser tab share the same on-device storage for that site.

---

## Performance and Lighthouse results

All figures below were **measured on localhost** against the production build (`vite preview`), not on a deployed site. Results on real hosting and real devices will differ.

**Test conditions**

- Lighthouse 13.9.1 (CLI), headless Chrome 151, on Windows 11
- Mobile: Lighthouse's default simulated throttling (150 ms RTT, 1.6 Mbps, 4× CPU slowdown, 412×823 viewport)
- Desktop: Lighthouse's desktop preset
- Mobile scores are the **median of 3 runs** per page. Desktop is a single run per page.
- **First visit:** empty browser profile, no service worker, no data.
- **Returning user:** service worker installed and 300 expenses stored.

**Median scores — Performance / Accessibility / Best Practices / SEO**

| Page | Mobile, first visit | Mobile, returning user | Desktop |
|---|---|---|---|
| Dashboard | 93 / 100 / 100 / 100 | 92 / 100 / 100 / 100 | 100 / 100 / 100 / 100 |
| Expenses | 97 / 100 / 100 / 100 | 91 / 100 / 100 / 100 | 100 / 100 / 100 / 100 |
| Insights | 94 / 100 / 100 / 100 | 94 / 100 / 100 / 100 | 100 / 100 / 100 / 100 |
| Settings | 95 / 100 / 100 / 100 | 95 / 100 / 100 / 100 | 100 / 100 / 100 / 100 |

**Key metrics (mobile medians)**

| Scenario | LCP | TBT | CLS |
|---|---|---|---|
| First visit | 2.6 – 3.1 s | 72 – 166 ms | 0.000 |
| Returning user | 0.4 – 0.5 s | 271 – 392 ms | 0.000 |

Individual Performance runs vary. Two of the 12 returning-user runs scored 85 (Dashboard) and 88 (Insights). All other runs scored 90 or higher.

**Large-dataset test:** 10,000 expenses, CPU slowed 4×, measured with Playwright.

- Pages are ready in 466–771 ms.
- A search across all months takes 532 ms.
- The slowest keystroke while typing a search took 72–152 ms, across 3 runs.

---

## Known limitations

- **No sync between devices or browsers.** This is by design: data lives on one device. Use JSON backup and import to move it.
- **Data can be lost if browser storage is cleared**, and in private browsing windows. Regular backups are the only protection.
- **First load needs a connection.** The app can't be used offline until it has been opened online once.
- **Single currency at a time.** Changing the currency doesn't convert existing amounts.
- **First visit on slow mobile networks:** the page is rendered by JavaScript, so content appears after about 160 kB (gzip) has downloaded. Lighthouse measured an LCP of 2.6–3.1 s on simulated slow 4G.
- **Returning-user Performance** varies between runs. Lighthouse counts all start-up JavaScript as blocking time when the page is served instantly from the service worker.
- **Charts below the fold** show a same-size placeholder briefly as they're scrolled into view.
- **Lighthouse figures are from localhost.** They haven't been re-measured on the deployed site.

---

## Deploying to Vercel

Ledgerly is a static site, so no server, functions or environment variables are needed. The included `vercel.json` sets up the build:

| Setting | Value |
|---|---|
| Framework | Vite |
| Install command | `npm ci` |
| Build command | `npm run build` |
| Output directory | `dist` |
| Rewrites | Every path except `/assets/*` falls back to `/index.html`, so refreshing `/expenses`, `/insights` or `/settings` works. Missing hashed assets return a real 404 instead of HTML. |
| Headers | `/assets/*` is cached for a year (`immutable`; file names are content-hashed). `/sw.js` is always revalidated, so updates are detected promptly. |

**Option A — Vercel dashboard (Git)**

1. Push the project to a GitHub, GitLab or Bitbucket repository.
2. In Vercel, choose **Add New… → Project** and import the repository.
3. Vercel reads `vercel.json`, so leave the build settings as detected and add no environment variables.
4. Click **Deploy**. Each later push creates a preview deployment, and pushes to the default branch update production.

**Option B — Vercel CLI**

```powershell
npm i -g vercel
vercel login
vercel          # preview deployment
vercel --prod   # production deployment
```

**After deploying, check that:**

- `/expenses` loads when opened or refreshed directly
- `/manifest.webmanifest` and `/sw.js` return 200
- DevTools → Application shows the service worker as activated
- the app still loads with DevTools → Network → Offline enabled after the first visit

---

## Future improvements

These features are **not implemented**; they are ideas for future versions.

- Recurring expenses (rent, subscriptions) that add themselves each month
- Per-category budgets
- Optional end-to-end-encrypted sync between devices, with no plain-text data on a server
- Multiple currencies with exchange rates
- Receipt photos stored locally
- Yearly reports and custom date ranges
- End-to-end browser tests committed to the repository and run in CI

---

## License

Released under the [MIT License](LICENSE).
