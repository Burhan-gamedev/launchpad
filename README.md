# Launchpad

A fully static, local-first, installable Progressive Web App (PWA) command center for managing up to two active projects at a time, logging daily progress, parking distracting ideas behind a 7-day lock, and generating blunt weekly technical reviews.

## Running Locally

### Prerequisites

- Node.js 22+
- npm 10+
- A Gemini API key (configured inside **Settings** in the app for Weekly Reviews)

### Setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Start the development server (served at `http://localhost:3000/launchpad/`):

   ```bash
   npm run dev
   ```

3. Run the unit test suite (Vitest):

   ```bash
   npm test
   ```

4. Build the static bundle (`dist/`):

   ```bash
   npm run build
   ```

5. Preview the production build locally:

   ```bash
   npm run preview
   ```

6. Type-check the codebase:

   ```bash
   npm run lint
   ```

### Gemini API Key Setup (Client-Side Only)

Launchpad has no backend server and embeds no API keys in source files or build outputs. To enable the **Weekly Review** feature:

1. Open **Settings** inside the app.
2. Paste your Gemini API key under **Gemini API Key** and click **Save key**.
3. The key is stored solely in IndexedDB on that device and called directly from your browser via `@google/genai`.

### Dev-Only Sample Data

When running in development (`npm run dev`), open **Settings** and click **Seed 3-week sample data** to populate 21 days of realistic logs, active/paused/completed projects, locked and unlocked parked ideas, and a prior weekly review.

---

## Deploying to GitHub Pages

Launchpad is configured with `base: '/launchpad/'` in `vite.config.ts` (matching a repository named `launchpad`).

1. Push the repository to GitHub with `main` as the default branch.
2. In your GitHub repository settings, go to **Settings > Pages** and set **Source** to **GitHub Actions**.
3. Every push to `main` triggers `.github/workflows/deploy.yml`, which runs `npm ci`, `npm test`, `npm run build`, and deploys `dist/` to `https://<username>.github.io/launchpad/`.

---

## Installing as a PWA

Launchpad ships with a Web App Manifest (`start_url: '/launchpad/'`, `scope: '/launchpad/'`), dedicated PNG icons (`192x192`, `512x512`, maskable `512x512`, and `180x180` Apple touch icon), and a Workbox service worker that precaches the app shell for offline use.

### Desktop (Chrome / Edge / Brave)

1. Open Launchpad over `https://` (e.g. GitHub Pages) or `http://localhost:3000/launchpad/`.
2. Click **Install App** in the bottom-left sidebar (or in **Settings**), or click the install icon in the browser address bar.
3. Confirm **Install** to launch Launchpad in its own standalone window.

### Android (Chrome)

1. Open Launchpad in Chrome on Android.
2. Tap **Install App** inside **Settings** (or open Chrome's three-dot menu and tap **Install app** / **Add to Home screen**).
3. Confirm installation; Launchpad appears in your app drawer and runs offline using IndexedDB.

### iOS (Safari)

1. Open Launchpad in Safari on iPhone or iPad.
2. Tap **Install on iOS** in **Settings** (or tap Safari's **Share** button).
3. Tap **Add to Home Screen** and confirm.

---

## Folder Structure

```text
├── .github/workflows/deploy.yml # GitHub Pages CI/CD workflow
├── public/                      # Static SVG & PNG PWA icons
├── src/
│   ├── components/              # Reusable UI components (modals, dot grid, markdown view, PWA controls)
│   ├── context/                 # React Context & hooks (LaunchpadContext, usePWAInstall, useOnlineStatus)
│   ├── db/                      # Dexie IndexedDB schema, typed domain errors, and repository functions
│   ├── logic/                   # Pure business rules (date math, streaks, 7-day locks, active limits, backup)
│   │   └── __tests__/           # Vitest unit tests covering every function in /src/logic
│   ├── screens/                 # Top-level screens: Today, Projects, Parking Lot, Weekly Review, Settings
│   ├── services/                # Browser-side @google/genai wrapper for Weekly Review
│   ├── App.tsx                  # Responsive layout shell (desktop sidebar, mobile bottom nav, shortcuts)
│   ├── index.css                # Tailwind CSS v4 theme and base dark styling
│   └── main.tsx                 # App entry point & service worker registration
└── vite.config.ts               # Vite + VitePWA manifest and Workbox offline config (base: /launchpad/)
```

### Architecture Boundaries

- **Pure Logic (`/src/logic`)**: Zero DOM, React, or IndexedDB imports. Every date calculation uses local calendar dates (`YYYY-MM-DD`).
- **Persistence (`/src/db`)**: All IndexedDB reads/writes go through repository functions that enforce invariants atomically inside Dexie transactions (max 2 active projects, 7-day idea lock, single editable `TodayFocus` per day, one review per Monday-start week, and device-local settings).
- **UI (`/src/components`, `/src/screens`)**: Never imports Dexie or `db` directly. Consumes data and actions exclusively via `useLaunchpad()`.

---

## How to Add a New Feature

Follow the four-layer flow from bottom to top:

### 1. Add a Table (`/src/logic/types.ts` + `/src/db/database.ts`)

1. Define the TypeScript interface in `src/logic/types.ts` (including `id`, `createdAt`, `updatedAt`).
2. Add the table property and schema indexes in a new `this.version(N).stores({ ... })` block inside `LaunchpadDatabase` in `src/db/database.ts`.
3. Update `LaunchpadBackup` in `src/logic/types.ts` and `validateBackupPayload` in `src/logic/backup.ts` if the table should be included in JSON backups.

### 2. Write Pure Logic (`/src/logic/<feature>.ts` + `__tests__/`)

1. Add pure validation, calculation, and formatting functions in `src/logic/<feature>.ts` and export them from `src/logic/index.ts`.
2. Add unit tests in `src/logic/__tests__/<feature>.test.ts` and verify with `npm test`.

### 3. Add Repository Functions (`/src/db/<feature>Repo.ts`)

1. Create `src/db/<feature>Repo.ts` implementing CRUD and transactionally enforcing all domain invariants using functions from `src/logic`.
2. Export the repository functions from `src/db/index.ts` and expose state/actions through `src/context/LaunchpadContext.tsx`.

### 4. Build the Screen or Component (`/src/screens/` & `/src/App.tsx`)

1. Create the UI component/screen reading state and calling actions via `useLaunchpad()`.
2. Wire the screen into `NAV_ITEMS` and keyboard/tab navigation in `src/App.tsx`.
