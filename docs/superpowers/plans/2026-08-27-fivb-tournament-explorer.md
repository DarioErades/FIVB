# FIVB Tournament Explorer Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a static React SPA that browses FIVB beach volleyball tournaments, matches/results, and player history by calling FIVB's public VIS API directly from the browser.

**Architecture:** Vite + React + TypeScript SPA, no backend. A small typed client (`src/api/visClient.ts`) builds VIS XML requests, fetches them (VIS is CORS-open), and parses responses with `DOMParser`. TanStack Query caches per-tournament/per-player data; two large flat lists (all players, all team-roster entries) are cached across sessions in IndexedDB so search and player-career lookups are instant after a one-time background download.

**Tech Stack:** React 18, TypeScript, Vite, Tailwind CSS, React Router, TanStack Query, Vitest + React Testing Library, native IndexedDB (no extra dependency).

**Spec:** [docs/superpowers/specs/2026-08-27-fivb-tournament-explorer-design.md](../specs/2026-08-27-fivb-tournament-explorer-design.md)

## Global Constraints

- No backend/server component — every data fetch goes straight from the browser to `https://www.fivb.org/Vis2009/XmlRequest.asmx`.
- No API keys — the VIS endpoint used is unauthenticated.
- Client-side filtering only — VIS's `Filter` attribute names are undocumented and mostly unverified for the tournament/player list endpoints; only `NoTournament` and paired `NoPlayer1`+`NoPlayer2` filters on `GetBeachMatchList`/`GetBeachTeamList` are confirmed reliable (verified by hand during design). Never assume an unverified filter attribute works — always verify with a manual curl check before relying on it, and fall back to "fetch full list once, filter in JS" otherwise.
- Category classification (Elite16/Challenge/Future/CEV/Snow) is best-effort, derived from tournament title keywords, not a documented API field. Unmatched tournaments fall into an "Other" bucket that is always visible — nothing is hidden by misclassification.
- Every data-fetching hook must expose loading/error/empty states; no bare `undefined` rendering.

---

## Verified VIS API facts (reference for every task below)

Confirmed by hand against `https://www.fivb.org/Vis2009/XmlRequest.asmx/<Type>?Request=<url-encoded XML>`:

- **`GetBeachTournamentList`** — `Fields='No Title Code Season StartDate Gender Type CountryName'`. Returns all ~9,270 tournaments (~1.6MB); no working server-side filter found — fetch once, filter/search/group in JS. `Gender="0"` = Men, `Gender="1"` = Women.
- **`GetBeachMatchList`** — `Fields='NoInTournament RoundName Court LocalDate LocalTime PointsTeamASet1 PointsTeamBSet1 PointsTeamASet2 PointsTeamBSet2 PointsTeamASet3 PointsTeamBSet3 MatchPointsA MatchPointsB TeamAName TeamBName No'` with `<Filter NoTournament='8940'/>` — **confirmed working**, returns only that tournament's matches (verified: tournament No 8940 = `MNZL2026`, returned exactly 40 matches split correctly across qualification + main draw).
- **`GetBeachTeamList`** — `Fields='No NoTournament NoPlayer1 NoPlayer2 Player1FirstName Player1LastName Player2FirstName Player2LastName FederationCode Rank EarnedPointsTeam'` with `<Filter NoTournament='8940'/>` — **confirmed working** (returned 35 teams for that tournament). Also confirmed: `<Filter NoPlayer1='X' NoPlayer2='Y'/>` (both required) returns every team where that exact pair played together, across all tournaments/seasons.
- **`GetPlayer`** — `<Request Type='GetPlayer' No='182395' Fields='No FirstName LastName FederationCode Gender'/>` (no `Filter` element, `No` is a direct request attribute) — confirmed working.
- **`GetPlayerList`** — `Fields='No FirstName LastName FederationCode Gender'`, ~130,964 players, ~14.6MB with these fields, no working name filter found.
- Root element name signals errors: `BadParameter`, `BadRequestSyntax`, `FilterParameterMissing` — treat any of these as request failures.
- `NbItems` on the root element is **not** the filtered count — it's the endpoint's total corpus size. Never use it to detect whether a filter worked; only the actual child element count/content tells you that.

---

### Task 1: Project scaffolding

**Files:**
- Create: `package.json`, `tsconfig.json`, `tsconfig.node.json`, `vite.config.ts`, `tailwind.config.js`, `postcss.config.js`, `index.html`, `.gitignore`
- Create: `src/main.tsx`, `src/App.tsx`, `src/index.css`
- Create: `tests/setup.ts`

**Interfaces:**
- Produces: a working Vite dev server, `npm test` running Vitest, Tailwind classes usable in JSX.

- [ ] **Step 1: Scaffold the Vite React-TS template**

```bash
npm create vite@latest . -- --template react-ts
```

(Run inside `A:/FIVB`; accept overwriting the empty directory.)

- [ ] **Step 2: Install runtime and dev dependencies**

```bash
npm install react-router-dom @tanstack/react-query
npm install -D tailwindcss postcss autoprefixer vitest jsdom @testing-library/react @testing-library/jest-dom @testing-library/user-event fake-indexeddb
```

- [ ] **Step 3: Initialize Tailwind config**

```bash
npx tailwindcss init -p
```

Edit `tailwind.config.js` content globs:

```js
/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: { extend: {} },
  plugins: [],
};
```

Replace `src/index.css` with:

```css
@tailwind base;
@tailwind components;
@tailwind utilities;
```

- [ ] **Step 4: Configure Vitest in `vite.config.ts`**

```ts
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    setupFiles: ['./tests/setup.ts'],
    globals: true,
  },
});
```

Create `tests/setup.ts`:

```ts
import '@testing-library/jest-dom/vitest';
```

Add to `package.json` `scripts`: `"test": "vitest run"`, `"test:watch": "vitest"`.

- [ ] **Step 5: Write a trivial smoke test to prove the toolchain works**

Create `src/App.test.tsx`:

```tsx
import { render, screen } from '@testing-library/react';
import App from './App';

test('renders the app shell heading', () => {
  render(<App />);
  expect(screen.getByText(/FIVB Tournament Explorer/i)).toBeInTheDocument();
});
```

Replace `src/App.tsx` with a minimal placeholder:

```tsx
export default function App() {
  return <h1 className="text-2xl font-bold p-4">FIVB Tournament Explorer</h1>;
}
```

- [ ] **Step 6: Run the test and confirm it passes**

Run: `npm test`
Expected: 1 passed.

- [ ] **Step 7: Confirm the dev server boots**

Run: `npm run build`
Expected: build succeeds with no TypeScript errors.

- [ ] **Step 8: Commit**

```bash
git add -A
git commit -m "chore: scaffold Vite React-TS app with Tailwind and Vitest"
```

---

### Task 2: App shell — routing, query client, layout

**Files:**
- Create: `src/router.tsx`
- Create: `src/components/layout/AppLayout.tsx`
- Test: `src/components/layout/AppLayout.test.tsx`
- Modify: `src/App.tsx`, `src/main.tsx`

**Interfaces:**
- Produces: `<AppLayout>` (nav + `<Outlet/>` + footer), a `router` exporting a `RouterProvider`-ready `createBrowserRouter` result with placeholder routes at `/`, `/tournament/:tournamentNo`, `/players`, `/players/:playerNo`, `/rankings`.
- Consumes: nothing yet (later tasks replace placeholder route elements).

- [ ] **Step 1: Write the failing layout test**

```tsx
// src/components/layout/AppLayout.test.tsx
import { render, screen } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import AppLayout from './AppLayout';

test('renders nav links to all main sections', () => {
  const router = createMemoryRouter(
    [{ element: <AppLayout />, children: [{ path: '/', element: <div>home</div> }] }],
    { initialEntries: ['/'] }
  );
  render(<RouterProvider router={router} />);
  expect(screen.getByRole('link', { name: /calendar/i })).toBeInTheDocument();
  expect(screen.getByRole('link', { name: /players/i })).toBeInTheDocument();
  expect(screen.getByRole('link', { name: /rankings/i })).toBeInTheDocument();
});
```

- [ ] **Step 2: Run it and confirm it fails**

Run: `npm test -- AppLayout`
Expected: FAIL — `AppLayout` module doesn't exist.

- [ ] **Step 3: Implement `AppLayout`**

```tsx
// src/components/layout/AppLayout.tsx
import { Link, Outlet } from 'react-router-dom';

export default function AppLayout() {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <header className="bg-slate-900 text-white">
        <nav className="max-w-6xl mx-auto flex gap-6 p-4">
          <Link to="/" className="font-semibold">FIVB Tournament Explorer</Link>
          <Link to="/">Calendar</Link>
          <Link to="/players">Players</Link>
          <Link to="/rankings">Rankings</Link>
        </nav>
      </header>
      <main className="flex-1 max-w-6xl mx-auto w-full p-4">
        <Outlet />
      </main>
      <footer className="text-center text-sm text-slate-500 p-4">
        Data from the FIVB VIS public API.
      </footer>
    </div>
  );
}
```

- [ ] **Step 4: Run the test and confirm it passes**

Run: `npm test -- AppLayout`
Expected: PASS.

- [ ] **Step 5: Wire up the router and query client**

```tsx
// src/router.tsx
import { createBrowserRouter } from 'react-router-dom';
import AppLayout from './components/layout/AppLayout';

export const router = createBrowserRouter([
  {
    element: <AppLayout />,
    children: [
      { path: '/', element: <div>Home placeholder</div> },
      { path: '/tournament/:tournamentNo', element: <div>Tournament placeholder</div> },
      { path: '/players', element: <div>Players placeholder</div> },
      { path: '/players/:playerNo', element: <div>Player profile placeholder</div> },
      { path: '/rankings', element: <div>Rankings placeholder</div> },
    ],
  },
]);
```

```tsx
// src/App.tsx
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { RouterProvider } from 'react-router-dom';
import { router } from './router';

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: 2, refetchOnWindowFocus: false } },
});

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  );
}
```

- [ ] **Step 6: Update the Task 1 smoke test for the new shell**

Replace `src/App.test.tsx`:

```tsx
import { render, screen } from '@testing-library/react';
import App from './App';

test('renders the app nav', () => {
  render(<App />);
  expect(screen.getByText(/FIVB Tournament Explorer/i)).toBeInTheDocument();
});
```

- [ ] **Step 7: Run all tests**

Run: `npm test`
Expected: all pass.

- [ ] **Step 8: Commit**

```bash
git add -A
git commit -m "feat: app shell with routing, query client, and nav layout"
```

---

### Task 3: VIS API core client

**Files:**
- Create: `src/api/visClient.ts`
- Test: `src/api/visClient.test.ts`

**Interfaces:**
- Produces:
  - `visRequest(type: string, fields: string, filter?: Record<string, string | number>): Promise<Element[]>`
  - `attr(el: Element, name: string): string`
  - `attrNum(el: Element, name: string): number | null`
- Consumes: global `fetch`, `DOMParser` (both available in browsers and in the jsdom test environment).

- [ ] **Step 1: Write failing tests covering success, filter encoding, and error responses**

```ts
// src/api/visClient.test.ts
import { describe, test, expect, vi, beforeEach } from 'vitest';
import { visRequest, attr, attrNum } from './visClient';

describe('visRequest', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  test('parses a successful response into child elements', async () => {
    const xml = `<BeachTournaments NbItems="2"><BeachTournament No="1" Title="A"/><BeachTournament No="2" Title="B"/></BeachTournaments>`;
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, text: () => Promise.resolve(xml) }));

    const elements = await visRequest('GetBeachTournamentList', 'No Title');

    expect(elements).toHaveLength(2);
    expect(attr(elements[0], 'Title')).toBe('A');
  });

  test('includes a Filter element with the given attributes', async () => {
    const xml = `<BeachMatches NbItems="0"></BeachMatches>`;
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, text: () => Promise.resolve(xml) });
    vi.stubGlobal('fetch', fetchMock);

    await visRequest('GetBeachMatchList', 'No', { NoTournament: 8940 });

    const calledUrl = fetchMock.mock.calls[0][0] as string;
    const decoded = decodeURIComponent(calledUrl);
    expect(decoded).toContain("<Filter NoTournament='8940'/>");
  });

  test('throws when the HTTP response is not ok', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 500, statusText: 'Server Error' }));
    await expect(visRequest('GetBeachTournamentList', 'No')).rejects.toThrow(/500/);
  });

  test('throws when VIS returns a BadParameter error document', async () => {
    const xml = `<BadParameter id="1002">Type</BadParameter>`;
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, text: () => Promise.resolve(xml) }));
    await expect(visRequest('GetBeachPlayer', 'No')).rejects.toThrow(/BadParameter/);
  });
});

describe('attr / attrNum', () => {
  test('attr returns empty string for a missing attribute', () => {
    const el = new DOMParser().parseFromString('<x/>', 'application/xml').documentElement;
    expect(attr(el, 'Missing')).toBe('');
  });

  test('attrNum parses numbers and returns null for empty/missing', () => {
    const el = new DOMParser().parseFromString('<x A="21" B=""/>', 'application/xml').documentElement;
    expect(attrNum(el, 'A')).toBe(21);
    expect(attrNum(el, 'B')).toBeNull();
    expect(attrNum(el, 'C')).toBeNull();
  });
});
```

- [ ] **Step 2: Run the tests and confirm they fail**

Run: `npm test -- visClient`
Expected: FAIL — `./visClient` doesn't exist.

- [ ] **Step 3: Implement `visClient.ts`**

```ts
// src/api/visClient.ts
const VIS_BASE_URL = 'https://www.fivb.org/Vis2009/XmlRequest.asmx';

const ERROR_ROOT_TAGS = new Set([
  'BadParameter',
  'BadRequestSyntax',
  'FilterParameterMissing',
  'ParameterMissing',
  'NotInNewFormat',
]);

function escapeXmlAttr(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/'/g, '&apos;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export async function visRequest(
  type: string,
  fields: string,
  filter?: Record<string, string | number>
): Promise<Element[]> {
  const filterXml = filter
    ? `<Filter ${Object.entries(filter)
        .map(([key, value]) => `${key}='${escapeXmlAttr(String(value))}'`)
        .join(' ')}/>`
    : '';
  const requestXml = `<Request Type='${type}' Fields='${fields}'>${filterXml}</Request>`;
  const url = `${VIS_BASE_URL}/${type}?Request=${encodeURIComponent(requestXml)}`;

  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`VIS API request failed: ${response.status} ${response.statusText}`);
  }

  const text = await response.text();
  const doc = new DOMParser().parseFromString(text, 'application/xml');
  const root = doc.documentElement;

  if (ERROR_ROOT_TAGS.has(root.tagName)) {
    throw new Error(`VIS API error: ${root.tagName} - ${root.textContent}`);
  }

  return Array.from(root.children);
}

export function attr(el: Element, name: string): string {
  return el.getAttribute(name) ?? '';
}

export function attrNum(el: Element, name: string): number | null {
  const value = el.getAttribute(name);
  if (value === null || value === '') return null;
  const num = Number(value);
  return Number.isNaN(num) ? null : num;
}
```

- [ ] **Step 4: Run the tests and confirm they pass**

Run: `npm test -- visClient`
Expected: all pass.

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "feat: VIS API core client with typed request/response helpers"
```

---

### Task 4: Tournament category classifier

**Files:**
- Create: `src/features/tournaments/categories.ts`
- Test: `src/features/tournaments/categories.test.ts`

**Interfaces:**
- Produces: `type TournamentCategory = 'Elite16' | 'Challenge' | 'Future' | 'CEV' | 'Snow' | 'Other'`, `classifyTournament(title: string): TournamentCategory`, `ALL_CATEGORIES: TournamentCategory[]`.

- [ ] **Step 1: Write the failing test using real tournament titles observed on the reference site**

```ts
// src/features/tournaments/categories.test.ts
import { test, expect } from 'vitest';
import { classifyTournament } from './categories';

test.each([
  ['BPT Elite João Pessoa', 'Elite16'],
  ['BPT Elite16 Hamburg', 'Elite16'],
  ['BPT Challenge Bhubaneswar', 'Challenge'],
  ['BPT Futures Mount Maunganui', 'Future'],
  ['CEV U20 - Vilnius', 'CEV'],
  ['Snow Volleyball World Tour', 'Snow'],
  ['Torneo Sudamericano - João Pessoa', 'Other'],
])('classifies "%s" as %s', (title, expected) => {
  expect(classifyTournament(title)).toBe(expected);
});
```

- [ ] **Step 2: Run it and confirm it fails**

Run: `npm test -- categories`
Expected: FAIL — module doesn't exist.

- [ ] **Step 3: Implement the classifier**

```ts
// src/features/tournaments/categories.ts
export type TournamentCategory = 'Elite16' | 'Challenge' | 'Future' | 'CEV' | 'Snow' | 'Other';

export const ALL_CATEGORIES: TournamentCategory[] = ['Elite16', 'Challenge', 'Future', 'CEV', 'Snow', 'Other'];

const RULES: Array<[RegExp, TournamentCategory]> = [
  [/elite\s*16|BPT\s+Elite\b/i, 'Elite16'],
  [/challenge/i, 'Challenge'],
  [/futures?\b/i, 'Future'],
  [/\bCEV\b/i, 'CEV'],
  [/\bsnow\b/i, 'Snow'],
];

export function classifyTournament(title: string): TournamentCategory {
  for (const [pattern, category] of RULES) {
    if (pattern.test(title)) return category;
  }
  return 'Other';
}
```

- [ ] **Step 4: Run the test and confirm it passes**

Run: `npm test -- categories`
Expected: all pass.

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "feat: best-effort tournament category classifier"
```

---

### Task 5: Tournament list adapter + hook

**Files:**
- Create: `src/api/types.ts`
- Create: `src/features/tournaments/tournamentAdapter.ts`
- Test: `src/features/tournaments/tournamentAdapter.test.ts`
- Create: `src/features/tournaments/useTournaments.ts`

**Interfaces:**
- Consumes: `visRequest`, `attr`, `attrNum` from Task 3; `classifyTournament` from Task 4.
- Produces:
  - `interface Tournament { no: string; code: string; title: string; season: number; startDate: string; gender: 'M' | 'W'; countryName: string; category: TournamentCategory }`
  - `fetchAllTournaments(): Promise<Tournament[]>`
  - `useTournaments()` — TanStack Query hook returning `{ data, isLoading, isError, error }` where `data` is `Tournament[] | undefined`.

- [ ] **Step 1: Add shared domain types**

```ts
// src/api/types.ts
import type { TournamentCategory } from '../features/tournaments/categories';

export interface Tournament {
  no: string;
  code: string;
  title: string;
  season: number;
  startDate: string;
  gender: 'M' | 'W';
  countryName: string;
  category: TournamentCategory;
}
```

- [ ] **Step 2: Write the failing adapter test**

```ts
// src/features/tournaments/tournamentAdapter.test.ts
import { test, expect, vi } from 'vitest';
import * as visClient from '../../api/visClient';
import { fetchAllTournaments } from './tournamentAdapter';

test('parses tournament list XML into typed, categorized tournaments', async () => {
  const xml = `<BeachTournaments NbItems="2">
    <BeachTournament No="8940" Title="BPT Futures Mount Maunganui" Code="MNZL2026" Season="2026" StartDate="2026-02-05" Gender="0" CountryName="New Zealand"/>
    <BeachTournament No="9001" Title="BPT Elite João Pessoa" Code="MJOA2026" Season="2026" StartDate="2026-03-11" Gender="1" CountryName="Brazil"/>
  </BeachTournaments>`;
  const doc = new DOMParser().parseFromString(xml, 'application/xml');
  vi.spyOn(visClient, 'visRequest').mockResolvedValue(Array.from(doc.documentElement.children));

  const tournaments = await fetchAllTournaments();

  expect(tournaments).toEqual([
    { no: '8940', code: 'MNZL2026', title: 'BPT Futures Mount Maunganui', season: 2026, startDate: '2026-02-05', gender: 'M', countryName: 'New Zealand', category: 'Future' },
    { no: '9001', code: 'MJOA2026', title: 'BPT Elite João Pessoa', season: 2026, startDate: '2026-03-11', gender: 'W', countryName: 'Brazil', category: 'Elite16' },
  ]);
});
```

- [ ] **Step 3: Run it and confirm it fails**

Run: `npm test -- tournamentAdapter`
Expected: FAIL — module doesn't exist.

- [ ] **Step 4: Implement the adapter**

```ts
// src/features/tournaments/tournamentAdapter.ts
import { visRequest, attr } from '../../api/visClient';
import { classifyTournament } from './categories';
import type { Tournament } from '../../api/types';

const FIELDS = 'No Title Code Season StartDate Gender CountryName';

export async function fetchAllTournaments(): Promise<Tournament[]> {
  const elements = await visRequest('GetBeachTournamentList', FIELDS);
  return elements.map(parseTournament);
}

function parseTournament(el: Element): Tournament {
  const title = attr(el, 'Title');
  return {
    no: attr(el, 'No'),
    code: attr(el, 'Code'),
    title,
    season: Number(attr(el, 'Season')) || 0,
    startDate: attr(el, 'StartDate'),
    gender: attr(el, 'Gender') === '1' ? 'W' : 'M',
    countryName: attr(el, 'CountryName'),
    category: classifyTournament(title),
  };
}
```

- [ ] **Step 5: Run the test and confirm it passes**

Run: `npm test -- tournamentAdapter`
Expected: PASS.

- [ ] **Step 6: Add the caching hook (no separate test — it's a thin TanStack Query wrapper exercised via Task 6's component tests)**

```ts
// src/features/tournaments/useTournaments.ts
import { useQuery } from '@tanstack/react-query';
import { fetchAllTournaments } from './tournamentAdapter';

export function useTournaments() {
  return useQuery({
    queryKey: ['tournaments'],
    queryFn: fetchAllTournaments,
    staleTime: 1000 * 60 * 60,
  });
}
```

- [ ] **Step 7: Run the full test suite**

Run: `npm test`
Expected: all pass.

- [ ] **Step 8: Commit**

```bash
git add -A
git commit -m "feat: tournament list adapter and cached query hook"
```

---

### Task 6: Home page — table, filters, search

**Files:**
- Create: `src/features/tournaments/filterTournaments.ts`
- Test: `src/features/tournaments/filterTournaments.test.ts`
- Create: `src/features/tournaments/TournamentFilters.tsx`
- Create: `src/features/tournaments/TournamentTable.tsx`
- Create: `src/features/tournaments/HomePage.tsx`
- Test: `src/features/tournaments/HomePage.test.tsx`
- Modify: `src/router.tsx` (swap `/` placeholder for `<HomePage/>`)

**Interfaces:**
- Consumes: `Tournament`, `useTournaments()` from Task 5; `ALL_CATEGORIES`, `TournamentCategory` from Task 4.
- Produces: `interface TournamentFilterState { seasons: number[]; categories: TournamentCategory[]; gender: 'all' | 'M' | 'W'; search: string }`, `filterTournaments(tournaments: Tournament[], filters: TournamentFilterState): Tournament[]`.

- [ ] **Step 1: Write the failing filter-logic tests**

```ts
// src/features/tournaments/filterTournaments.test.ts
import { test, expect } from 'vitest';
import { filterTournaments, type TournamentFilterState } from './filterTournaments';
import type { Tournament } from '../../api/types';

const base: TournamentFilterState = { seasons: [], categories: [], gender: 'all', search: '' };

const tournaments: Tournament[] = [
  { no: '1', code: 'A', title: 'BPT Futures Maunganui', season: 2026, startDate: '2026-02-05', gender: 'M', countryName: 'New Zealand', category: 'Future' },
  { no: '2', code: 'B', title: 'BPT Elite João Pessoa', season: 2026, startDate: '2026-03-11', gender: 'W', countryName: 'Brazil', category: 'Elite16' },
  { no: '3', code: 'C', title: 'CEV U20 Vilnius', season: 2025, startDate: '2025-06-01', gender: 'M', countryName: 'Lithuania', category: 'CEV' },
];

test('returns all tournaments when no filters are set', () => {
  expect(filterTournaments(tournaments, base)).toHaveLength(3);
});

test('filters by season', () => {
  const result = filterTournaments(tournaments, { ...base, seasons: [2025] });
  expect(result.map((t) => t.no)).toEqual(['3']);
});

test('filters by category', () => {
  const result = filterTournaments(tournaments, { ...base, categories: ['Elite16'] });
  expect(result.map((t) => t.no)).toEqual(['2']);
});

test('filters by gender', () => {
  const result = filterTournaments(tournaments, { ...base, gender: 'W' });
  expect(result.map((t) => t.no)).toEqual(['2']);
});

test('filters by case-insensitive search over title and country', () => {
  expect(filterTournaments(tournaments, { ...base, search: 'brazil' }).map((t) => t.no)).toEqual(['2']);
  expect(filterTournaments(tournaments, { ...base, search: 'maunganui' }).map((t) => t.no)).toEqual(['1']);
});

test('combines filters with AND semantics', () => {
  const result = filterTournaments(tournaments, { ...base, seasons: [2026], gender: 'M' });
  expect(result.map((t) => t.no)).toEqual(['1']);
});
```

- [ ] **Step 2: Run it and confirm it fails**

Run: `npm test -- filterTournaments`
Expected: FAIL — module doesn't exist.

- [ ] **Step 3: Implement `filterTournaments.ts`**

```ts
// src/features/tournaments/filterTournaments.ts
import type { Tournament } from '../../api/types';
import type { TournamentCategory } from './categories';

export interface TournamentFilterState {
  seasons: number[];
  categories: TournamentCategory[];
  gender: 'all' | 'M' | 'W';
  search: string;
}

export function filterTournaments(tournaments: Tournament[], filters: TournamentFilterState): Tournament[] {
  const query = filters.search.trim().toLowerCase();
  return tournaments.filter((t) => {
    if (filters.seasons.length && !filters.seasons.includes(t.season)) return false;
    if (filters.categories.length && !filters.categories.includes(t.category)) return false;
    if (filters.gender !== 'all' && t.gender !== filters.gender) return false;
    if (query && !t.title.toLowerCase().includes(query) && !t.countryName.toLowerCase().includes(query)) {
      return false;
    }
    return true;
  });
}
```

- [ ] **Step 4: Run the test and confirm it passes**

Run: `npm test -- filterTournaments`
Expected: PASS.

- [ ] **Step 5: Build the filter controls component**

```tsx
// src/features/tournaments/TournamentFilters.tsx
import { ALL_CATEGORIES, type TournamentCategory } from './categories';
import type { TournamentFilterState } from './filterTournaments';

interface Props {
  seasons: number[];
  value: TournamentFilterState;
  onChange: (next: TournamentFilterState) => void;
}

export default function TournamentFilters({ seasons, value, onChange }: Props) {
  function toggleCategory(category: TournamentCategory) {
    const next = value.categories.includes(category)
      ? value.categories.filter((c) => c !== category)
      : [...value.categories, category];
    onChange({ ...value, categories: next });
  }

  return (
    <div className="flex flex-wrap gap-4 items-center mb-4">
      <input
        type="search"
        placeholder="Search tournaments or country..."
        value={value.search}
        onChange={(e) => onChange({ ...value, search: e.target.value })}
        className="border rounded px-3 py-1.5 flex-1 min-w-[200px]"
        aria-label="Search tournaments"
      />
      <select
        value={value.seasons[0] ?? ''}
        onChange={(e) => onChange({ ...value, seasons: e.target.value ? [Number(e.target.value)] : [] })}
        className="border rounded px-2 py-1.5"
        aria-label="Season"
      >
        <option value="">All seasons</option>
        {seasons.map((s) => (
          <option key={s} value={s}>{s}</option>
        ))}
      </select>
      <select
        value={value.gender}
        onChange={(e) => onChange({ ...value, gender: e.target.value as TournamentFilterState['gender'] })}
        className="border rounded px-2 py-1.5"
        aria-label="Gender"
      >
        <option value="all">All</option>
        <option value="M">Men</option>
        <option value="W">Women</option>
      </select>
      <div className="flex flex-wrap gap-2">
        {ALL_CATEGORIES.map((category) => (
          <label key={category} className="flex items-center gap-1 text-sm">
            <input
              type="checkbox"
              checked={value.categories.includes(category)}
              onChange={() => toggleCategory(category)}
            />
            {category}
          </label>
        ))}
      </div>
    </div>
  );
}
```

- [ ] **Step 6: Build the tournament table component**

```tsx
// src/features/tournaments/TournamentTable.tsx
import { Link } from 'react-router-dom';
import type { Tournament } from '../../api/types';

export default function TournamentTable({ tournaments }: { tournaments: Tournament[] }) {
  if (tournaments.length === 0) {
    return <p className="text-slate-500 py-8 text-center">No tournaments match the current filters.</p>;
  }

  return (
    <table className="w-full text-sm border-collapse">
      <thead>
        <tr className="text-left border-b">
          <th className="py-2">Category</th>
          <th>Name</th>
          <th>Season</th>
          <th>Gender</th>
          <th>Start date</th>
          <th>Country</th>
        </tr>
      </thead>
      <tbody>
        {tournaments.map((t) => (
          <tr key={`${t.no}-${t.gender}`} className="border-b hover:bg-slate-100">
            <td className="py-2">{t.category}</td>
            <td>
              <Link to={`/tournament/${t.no}`} className="text-blue-700 hover:underline">
                {t.title}
              </Link>
            </td>
            <td>{t.season}</td>
            <td>{t.gender}</td>
            <td>{t.startDate}</td>
            <td>{t.countryName}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
```

- [ ] **Step 7: Write the failing HomePage integration test**

```tsx
// src/features/tournaments/HomePage.test.tsx
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { test, expect, vi } from 'vitest';
import * as tournamentAdapter from './tournamentAdapter';
import HomePage from './HomePage';
import type { Tournament } from '../../api/types';

const tournaments: Tournament[] = [
  { no: '1', code: 'A', title: 'BPT Futures Maunganui', season: 2026, startDate: '2026-02-05', gender: 'M', countryName: 'New Zealand', category: 'Future' },
  { no: '2', code: 'B', title: 'BPT Elite João Pessoa', season: 2025, startDate: '2025-03-11', gender: 'W', countryName: 'Brazil', category: 'Elite16' },
];

function renderHomePage() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <HomePage />
      </MemoryRouter>
    </QueryClientProvider>
  );
}

test('lists fetched tournaments and filters by search text', async () => {
  vi.spyOn(tournamentAdapter, 'fetchAllTournaments').mockResolvedValue(tournaments);
  renderHomePage();

  expect(await screen.findByText('BPT Futures Maunganui')).toBeInTheDocument();
  expect(screen.getByText('BPT Elite João Pessoa')).toBeInTheDocument();

  await userEvent.type(screen.getByLabelText(/search tournaments/i), 'Brazil');

  expect(screen.queryByText('BPT Futures Maunganui')).not.toBeInTheDocument();
  expect(screen.getByText('BPT Elite João Pessoa')).toBeInTheDocument();
});
```

- [ ] **Step 8: Run it and confirm it fails**

Run: `npm test -- HomePage`
Expected: FAIL — `HomePage` doesn't exist.

- [ ] **Step 9: Implement `HomePage.tsx`**

```tsx
// src/features/tournaments/HomePage.tsx
import { useMemo, useState } from 'react';
import { useTournaments } from './useTournaments';
import { filterTournaments, type TournamentFilterState } from './filterTournaments';
import TournamentFilters from './TournamentFilters';
import TournamentTable from './TournamentTable';

const EMPTY_FILTERS: TournamentFilterState = { seasons: [], categories: [], gender: 'all', search: '' };

export default function HomePage() {
  const { data: tournaments, isLoading, isError } = useTournaments();
  const [filters, setFilters] = useState<TournamentFilterState>(EMPTY_FILTERS);

  const seasons = useMemo(
    () => Array.from(new Set((tournaments ?? []).map((t) => t.season))).sort((a, b) => b - a),
    [tournaments]
  );

  const filtered = useMemo(
    () => filterTournaments(tournaments ?? [], filters),
    [tournaments, filters]
  );

  if (isLoading) return <p className="py-8 text-center text-slate-500">Loading tournaments...</p>;
  if (isError) return <p className="py-8 text-center text-red-600">Could not load tournaments. Please retry.</p>;

  return (
    <div>
      <h1 className="text-xl font-semibold mb-4">Tournament Calendar</h1>
      <TournamentFilters seasons={seasons} value={filters} onChange={setFilters} />
      <TournamentTable tournaments={filtered} />
    </div>
  );
}
```

- [ ] **Step 10: Run the test and confirm it passes**

Run: `npm test -- HomePage`
Expected: PASS.

- [ ] **Step 11: Wire the route**

In `src/router.tsx`, replace the `/` placeholder:

```tsx
import HomePage from './features/tournaments/HomePage';
// ...
{ path: '/', element: <HomePage /> },
```

- [ ] **Step 12: Run the full suite**

Run: `npm test`
Expected: all pass.

- [ ] **Step 13: Commit**

```bash
git add -A
git commit -m "feat: home page with tournament table, filters, and search"
```

---

### Task 7: Results feature — matches adapter, hook, grouped list

**Files:**
- Modify: `src/api/types.ts` (add `Match`)
- Create: `src/features/matches/matchAdapter.ts`
- Test: `src/features/matches/matchAdapter.test.ts`
- Create: `src/features/matches/useTournamentMatches.ts`
- Create: `src/features/matches/ResultsList.tsx`
- Test: `src/features/matches/ResultsList.test.tsx`

**Interfaces:**
- Consumes: `visRequest`, `attr`, `attrNum` from Task 3.
- Produces:
  - `interface Match { no: string; noInTournament: number; roundName: string; court: string; localDate: string; localTime: string; teamAName: string; teamBName: string; matchPointsA: number | null; matchPointsB: number | null; sets: { a: number; b: number }[] }`
  - `fetchTournamentMatches(tournamentNo: string): Promise<Match[]>`
  - `useTournamentMatches(tournamentNo: string)` — TanStack Query hook.
  - `<ResultsList matches={Match[]} />` — groups by `roundName` (in the order rounds first appear), each row expandable to show set scores.

- [ ] **Step 1: Add the `Match` type**

Append to `src/api/types.ts`:

```ts
export interface Match {
  no: string;
  noInTournament: number;
  roundName: string;
  court: string;
  localDate: string;
  localTime: string;
  teamAName: string;
  teamBName: string;
  matchPointsA: number | null;
  matchPointsB: number | null;
  sets: { a: number; b: number }[];
}
```

- [ ] **Step 2: Write the failing adapter test using real captured data**

```ts
// src/features/matches/matchAdapter.test.ts
import { test, expect, vi } from 'vitest';
import * as visClient from '../../api/visClient';
import { fetchTournamentMatches } from './matchAdapter';

test('parses match list XML into typed matches with set scores, filtered by tournament', async () => {
  const xml = `<BeachMatches NbItems="1">
    <BeachMatch No="513724" NoInTournament="1" RoundName="Round 1" Court="2" LocalDate="2026-02-05" LocalTime="11:40:00"
      TeamAName="Ukkelberg/Owen" TeamBName="Collins-Oldfield/Neshev"
      MatchPointsA="2" MatchPointsB="0"
      PointsTeamASet1="21" PointsTeamBSet1="13" PointsTeamASet2="21" PointsTeamBSet2="17" PointsTeamASet3="" PointsTeamBSet3=""/>
  </BeachMatches>`;
  const doc = new DOMParser().parseFromString(xml, 'application/xml');
  const spy = vi.spyOn(visClient, 'visRequest').mockResolvedValue(Array.from(doc.documentElement.children));

  const matches = await fetchTournamentMatches('8940');

  expect(spy).toHaveBeenCalledWith(
    'GetBeachMatchList',
    expect.any(String),
    { NoTournament: '8940' }
  );
  expect(matches).toEqual([
    {
      no: '513724',
      noInTournament: 1,
      roundName: 'Round 1',
      court: '2',
      localDate: '2026-02-05',
      localTime: '11:40:00',
      teamAName: 'Ukkelberg/Owen',
      teamBName: 'Collins-Oldfield/Neshev',
      matchPointsA: 2,
      matchPointsB: 0,
      sets: [{ a: 21, b: 13 }, { a: 21, b: 17 }],
    },
  ]);
});
```

- [ ] **Step 3: Run it and confirm it fails**

Run: `npm test -- matchAdapter`
Expected: FAIL — module doesn't exist.

- [ ] **Step 4: Implement the adapter**

```ts
// src/features/matches/matchAdapter.ts
import { visRequest, attr, attrNum } from '../../api/visClient';
import type { Match } from '../../api/types';

const FIELDS =
  'No NoInTournament RoundName Court LocalDate LocalTime TeamAName TeamBName MatchPointsA MatchPointsB ' +
  'PointsTeamASet1 PointsTeamBSet1 PointsTeamASet2 PointsTeamBSet2 PointsTeamASet3 PointsTeamBSet3';

export async function fetchTournamentMatches(tournamentNo: string): Promise<Match[]> {
  const elements = await visRequest('GetBeachMatchList', FIELDS, { NoTournament: tournamentNo });
  return elements.map(parseMatch);
}

function parseMatch(el: Element): Match {
  const sets: { a: number; b: number }[] = [];
  for (let setNum = 1; setNum <= 3; setNum += 1) {
    const a = attrNum(el, `PointsTeamASet${setNum}`);
    const b = attrNum(el, `PointsTeamBSet${setNum}`);
    if (a !== null && b !== null) sets.push({ a, b });
  }

  return {
    no: attr(el, 'No'),
    noInTournament: attrNum(el, 'NoInTournament') ?? 0,
    roundName: attr(el, 'RoundName'),
    court: attr(el, 'Court'),
    localDate: attr(el, 'LocalDate'),
    localTime: attr(el, 'LocalTime'),
    teamAName: attr(el, 'TeamAName'),
    teamBName: attr(el, 'TeamBName'),
    matchPointsA: attrNum(el, 'MatchPointsA'),
    matchPointsB: attrNum(el, 'MatchPointsB'),
    sets,
  };
}
```

- [ ] **Step 5: Run the test and confirm it passes**

Run: `npm test -- matchAdapter`
Expected: PASS.

- [ ] **Step 6: Add the query hook**

```ts
// src/features/matches/useTournamentMatches.ts
import { useQuery } from '@tanstack/react-query';
import { fetchTournamentMatches } from './matchAdapter';

export function useTournamentMatches(tournamentNo: string) {
  return useQuery({
    queryKey: ['tournamentMatches', tournamentNo],
    queryFn: () => fetchTournamentMatches(tournamentNo),
    enabled: Boolean(tournamentNo),
    staleTime: 1000 * 60 * 5,
  });
}
```

- [ ] **Step 7: Write the failing `ResultsList` test**

```tsx
// src/features/matches/ResultsList.test.tsx
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { test, expect } from 'vitest';
import ResultsList from './ResultsList';
import type { Match } from '../../api/types';

const matches: Match[] = [
  { no: '1', noInTournament: 1, roundName: 'Pool A', court: '2', localDate: '06-Feb', localTime: '08:00',
    teamAName: 'Reid/Fuller', teamBName: 'Bucknam/Karlenzig', matchPointsA: 2, matchPointsB: 1,
    sets: [{ a: 18, b: 21 }, { a: 21, b: 14 }, { a: 15, b: 8 }] },
  { no: '2', noInTournament: 26, roundName: 'Semifinals', court: 'CC', localDate: '08-Feb', localTime: '09:20',
    teamAName: 'Bushby/Schumann', teamBName: 'Malki/Takuma', matchPointsA: 2, matchPointsB: 1,
    sets: [{ a: 21, b: 17 }, { a: 19, b: 21 }, { a: 15, b: 12 }] },
];

test('groups matches under their round headings in first-seen order', () => {
  render(<ResultsList matches={matches} />);
  const headings = screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent);
  expect(headings).toEqual(['Pool A', 'Semifinals']);
});

test('expands a match row to reveal set scores', async () => {
  render(<ResultsList matches={matches} />);
  expect(screen.queryByText('18-21')).not.toBeInTheDocument();

  await userEvent.click(screen.getByText(/Reid\/Fuller/));

  expect(screen.getByText('18-21')).toBeInTheDocument();
  expect(screen.getByText('21-14')).toBeInTheDocument();
});
```

- [ ] **Step 8: Run it and confirm it fails**

Run: `npm test -- ResultsList`
Expected: FAIL — module doesn't exist.

- [ ] **Step 9: Implement `ResultsList.tsx`**

```tsx
// src/features/matches/ResultsList.tsx
import { useState } from 'react';
import type { Match } from '../../api/types';

function groupByRound(matches: Match[]): Array<[string, Match[]]> {
  const order: string[] = [];
  const groups = new Map<string, Match[]>();
  for (const match of matches) {
    if (!groups.has(match.roundName)) {
      groups.set(match.roundName, []);
      order.push(match.roundName);
    }
    groups.get(match.roundName)!.push(match);
  }
  return order.map((round) => [round, groups.get(round)!]);
}

export default function ResultsList({ matches }: { matches: Match[] }) {
  const [expanded, setExpanded] = useState<string | null>(null);

  if (matches.length === 0) {
    return <p className="text-slate-500 py-4">No matches available yet.</p>;
  }

  return (
    <div className="space-y-6">
      {groupByRound(matches).map(([round, roundMatches]) => (
        <section key={round}>
          <h3 className="text-lg font-semibold mb-2">{round}</h3>
          <ul className="divide-y">
            {roundMatches.map((match) => (
              <li key={match.no} className="py-2">
                <button
                  type="button"
                  onClick={() => setExpanded(expanded === match.no ? null : match.no)}
                  className="w-full text-left flex justify-between gap-4"
                >
                  <span>
                    {match.teamAName} vs {match.teamBName}
                  </span>
                  <span className="font-semibold">
                    {match.matchPointsA ?? '-'}-{match.matchPointsB ?? '-'}
                  </span>
                </button>
                {expanded === match.no && (
                  <div className="mt-2 text-sm text-slate-600 flex gap-3">
                    {match.sets.map((set, i) => (
                      <span key={i}>{set.a}-{set.b}</span>
                    ))}
                    <span className="ml-auto">{match.court} · {match.localDate} {match.localTime}</span>
                  </div>
                )}
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
```

- [ ] **Step 10: Run the test and confirm it passes**

Run: `npm test -- ResultsList`
Expected: PASS.

- [ ] **Step 11: Run the full suite and commit**

```bash
npm test
git add -A
git commit -m "feat: tournament results feature (matches adapter, hook, grouped list)"
```

---

### Task 8: Teams & ranking feature

**Files:**
- Modify: `src/api/types.ts` (add `Team`)
- Create: `src/features/teams/teamAdapter.ts`
- Test: `src/features/teams/teamAdapter.test.ts`
- Create: `src/features/teams/useTournamentTeams.ts`
- Create: `src/features/teams/TeamsTable.tsx`
- Create: `src/features/teams/RankingTable.tsx`
- Test: `src/features/teams/RankingTable.test.tsx`

**Interfaces:**
- Consumes: `visRequest`, `attr`, `attrNum` from Task 3.
- Produces:
  - `interface Team { no: string; noTournament: string; player1No: string; player2No: string; player1Name: string; player2Name: string; federationCode: string; rank: number | null; earnedPoints: number | null }`
  - `fetchTournamentTeams(tournamentNo: string): Promise<Team[]>`
  - `useTournamentTeams(tournamentNo: string)`
  - `<TeamsTable teams={Team[]} />`, `<RankingTable teams={Team[]} />` (sorted by `rank`, unranked teams excluded).

- [ ] **Step 1: Add the `Team` type**

Append to `src/api/types.ts`:

```ts
export interface Team {
  no: string;
  noTournament: string;
  player1No: string;
  player2No: string;
  player1Name: string;
  player2Name: string;
  federationCode: string;
  rank: number | null;
  earnedPoints: number | null;
}
```

- [ ] **Step 2: Write the failing adapter test using real captured data**

```ts
// src/features/teams/teamAdapter.test.ts
import { test, expect, vi } from 'vitest';
import * as visClient from '../../api/visClient';
import { fetchTournamentTeams } from './teamAdapter';

test('parses team list XML, filtered by tournament', async () => {
  const xml = `<BeachTeams NbItems="1">
    <BeachTeam No="3161616" NoTournament="8940" NoPlayer1="180742" NoPlayer2="199837"
      Player1FirstName="Lewis" Player1LastName="Jupp" Player2FirstName="Timothee" Player2LastName="Philippe"
      FederationCode="AUS" Rank="13" EarnedPointsTeam="140"/>
  </BeachTeams>`;
  const doc = new DOMParser().parseFromString(xml, 'application/xml');
  const spy = vi.spyOn(visClient, 'visRequest').mockResolvedValue(Array.from(doc.documentElement.children));

  const teams = await fetchTournamentTeams('8940');

  expect(spy).toHaveBeenCalledWith('GetBeachTeamList', expect.any(String), { NoTournament: '8940' });
  expect(teams).toEqual([
    {
      no: '3161616',
      noTournament: '8940',
      player1No: '180742',
      player2No: '199837',
      player1Name: 'Lewis Jupp',
      player2Name: 'Timothee Philippe',
      federationCode: 'AUS',
      rank: 13,
      earnedPoints: 140,
    },
  ]);
});
```

- [ ] **Step 3: Run it and confirm it fails**

Run: `npm test -- teamAdapter`
Expected: FAIL — module doesn't exist.

- [ ] **Step 4: Implement the adapter**

```ts
// src/features/teams/teamAdapter.ts
import { visRequest, attr, attrNum } from '../../api/visClient';
import type { Team } from '../../api/types';

const FIELDS =
  'No NoTournament NoPlayer1 NoPlayer2 Player1FirstName Player1LastName Player2FirstName Player2LastName ' +
  'FederationCode Rank EarnedPointsTeam';

export async function fetchTournamentTeams(tournamentNo: string): Promise<Team[]> {
  const elements = await visRequest('GetBeachTeamList', FIELDS, { NoTournament: tournamentNo });
  return elements.map(parseTeam);
}

function parseTeam(el: Element): Team {
  return {
    no: attr(el, 'No'),
    noTournament: attr(el, 'NoTournament'),
    player1No: attr(el, 'NoPlayer1'),
    player2No: attr(el, 'NoPlayer2'),
    player1Name: `${attr(el, 'Player1FirstName')} ${attr(el, 'Player1LastName')}`.trim(),
    player2Name: `${attr(el, 'Player2FirstName')} ${attr(el, 'Player2LastName')}`.trim(),
    federationCode: attr(el, 'FederationCode'),
    rank: attrNum(el, 'Rank'),
    earnedPoints: attrNum(el, 'EarnedPointsTeam'),
  };
}
```

- [ ] **Step 5: Run the test and confirm it passes**

Run: `npm test -- teamAdapter`
Expected: PASS.

- [ ] **Step 6: Add the query hook**

```ts
// src/features/teams/useTournamentTeams.ts
import { useQuery } from '@tanstack/react-query';
import { fetchTournamentTeams } from './teamAdapter';

export function useTournamentTeams(tournamentNo: string) {
  return useQuery({
    queryKey: ['tournamentTeams', tournamentNo],
    queryFn: () => fetchTournamentTeams(tournamentNo),
    enabled: Boolean(tournamentNo),
    staleTime: 1000 * 60 * 5,
  });
}
```

- [ ] **Step 7: Implement `TeamsTable.tsx`**

```tsx
// src/features/teams/TeamsTable.tsx
import { Link } from 'react-router-dom';
import type { Team } from '../../api/types';

export default function TeamsTable({ teams }: { teams: Team[] }) {
  if (teams.length === 0) return <p className="text-slate-500 py-4">No teams entered.</p>;

  return (
    <table className="w-full text-sm border-collapse">
      <thead>
        <tr className="text-left border-b">
          <th className="py-2">Team</th>
          <th>Country</th>
        </tr>
      </thead>
      <tbody>
        {teams.map((team) => (
          <tr key={team.no} className="border-b">
            <td className="py-2">
              <Link to={`/players/${team.player1No}`} className="text-blue-700 hover:underline">{team.player1Name}</Link>
              {' / '}
              <Link to={`/players/${team.player2No}`} className="text-blue-700 hover:underline">{team.player2Name}</Link>
            </td>
            <td>{team.federationCode}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
```

- [ ] **Step 8: Write the failing `RankingTable` test**

```tsx
// src/features/teams/RankingTable.test.tsx
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { test, expect } from 'vitest';
import RankingTable from './RankingTable';
import type { Team } from '../../api/types';

const teams: Team[] = [
  { no: '1', noTournament: '8940', player1No: 'p1', player2No: 'p2', player1Name: 'A', player2Name: 'B', federationCode: 'AUS', rank: 3, earnedPoints: 240 },
  { no: '2', noTournament: '8940', player1No: 'p3', player2No: 'p4', player1Name: 'C', player2Name: 'D', federationCode: 'USA', rank: 1, earnedPoints: 400 },
  { no: '3', noTournament: '8940', player1No: 'p5', player2No: 'p6', player1Name: 'E', player2Name: 'F', federationCode: 'NZL', rank: null, earnedPoints: null },
];

test('sorts ranked teams ascending by rank and excludes unranked teams', () => {
  render(<MemoryRouter><RankingTable teams={teams} /></MemoryRouter>);
  const rows = screen.getAllByRole('row').slice(1); // skip header row
  expect(rows).toHaveLength(2);
  expect(rows[0]).toHaveTextContent('C / D');
  expect(rows[1]).toHaveTextContent('A / B');
});
```

- [ ] **Step 9: Run it and confirm it fails**

Run: `npm test -- RankingTable`
Expected: FAIL — module doesn't exist.

- [ ] **Step 10: Implement `RankingTable.tsx`**

```tsx
// src/features/teams/RankingTable.tsx
import { Link } from 'react-router-dom';
import type { Team } from '../../api/types';

export default function RankingTable({ teams }: { teams: Team[] }) {
  const ranked = teams
    .filter((t): t is Team & { rank: number } => t.rank !== null)
    .sort((a, b) => a.rank - b.rank);

  if (ranked.length === 0) return <p className="text-slate-500 py-4">No ranking available yet.</p>;

  return (
    <table className="w-full text-sm border-collapse">
      <thead>
        <tr className="text-left border-b">
          <th className="py-2">Rank</th>
          <th>Team</th>
          <th>Country</th>
          <th>Points</th>
        </tr>
      </thead>
      <tbody>
        {ranked.map((team) => (
          <tr key={team.no} className="border-b">
            <td className="py-2">{team.rank}</td>
            <td>
              <Link to={`/players/${team.player1No}`} className="text-blue-700 hover:underline">{team.player1Name}</Link>
              {' / '}
              <Link to={`/players/${team.player2No}`} className="text-blue-700 hover:underline">{team.player2Name}</Link>
            </td>
            <td>{team.federationCode}</td>
            <td>{team.earnedPoints}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
```

- [ ] **Step 11: Run the test and confirm it passes**

Run: `npm test -- RankingTable`
Expected: PASS.

- [ ] **Step 12: Run the full suite and commit**

```bash
npm test
git add -A
git commit -m "feat: teams and ranking feature (adapter, hook, tables)"
```

---

### Task 9: Tournament detail page

**Files:**
- Create: `src/features/tournamentDetail/TournamentDetailPage.tsx`
- Test: `src/features/tournamentDetail/TournamentDetailPage.test.tsx`
- Modify: `src/router.tsx`

**Interfaces:**
- Consumes: `useTournaments` (Task 5), `useTournamentMatches` + `ResultsList` (Task 7), `useTournamentTeams` + `TeamsTable` + `RankingTable` (Task 8).
- Produces: page mounted at `/tournament/:tournamentNo` with tabs Results / Ranking / Teams, and a Main Draw / Qualification sub-toggle for Results (split by `Match.roundName` containing `"Qualification"` vs not — VIS's `RoundName` values observed are round names like "Pool A", "Round of 12", not phase names, so the phase split uses the count of matches: qualification rounds are named `"Round 1"`/`"Round 2"` while main draw rounds are pool/bracket names — implement via an explicit allow-list of qualification round names `['Round 1', 'Round 2', 'Round 3']` since that matches the confirmed sample data).

- [ ] **Step 1: Write the failing integration test**

```tsx
// src/features/tournamentDetail/TournamentDetailPage.test.tsx
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { test, expect, vi } from 'vitest';
import * as tournamentAdapter from '../tournaments/tournamentAdapter';
import * as matchAdapter from '../matches/matchAdapter';
import * as teamAdapter from '../teams/teamAdapter';
import TournamentDetailPage from './TournamentDetailPage';
import type { Tournament, Match, Team } from '../../api/types';

const tournament: Tournament = {
  no: '8940', code: 'MNZL2026', title: 'BPT Futures Mount Maunganui', season: 2026,
  startDate: '2026-02-05', gender: 'M', countryName: 'New Zealand', category: 'Future',
};
const matches: Match[] = [
  { no: '1', noInTournament: 1, roundName: 'Round 1', court: '2', localDate: '05-Feb', localTime: '11:40',
    teamAName: 'Ukkelberg/Owen', teamBName: 'Collins-Oldfield/Neshev', matchPointsA: 2, matchPointsB: 0, sets: [] },
  { no: '2', noInTournament: 1, roundName: 'Pool A', court: 'CC', localDate: '06-Feb', localTime: '08:00',
    teamAName: 'Reid/Fuller', teamBName: 'Bucknam/Karlenzig', matchPointsA: 2, matchPointsB: 1, sets: [] },
];
const teams: Team[] = [
  { no: 't1', noTournament: '8940', player1No: 'p1', player2No: 'p2', player1Name: 'Thomas Reid', player2Name: 'Bradley Fuller', federationCode: 'NZL', rank: 1, earnedPoints: 400 },
];

function renderPage() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={['/tournament/8940']}>
        <Routes>
          <Route path="/tournament/:tournamentNo" element={<TournamentDetailPage />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>
  );
}

test('shows tournament title and Main Draw results by default, then switches tabs', async () => {
  vi.spyOn(tournamentAdapter, 'fetchAllTournaments').mockResolvedValue([tournament]);
  vi.spyOn(matchAdapter, 'fetchTournamentMatches').mockResolvedValue(matches);
  vi.spyOn(teamAdapter, 'fetchTournamentTeams').mockResolvedValue(teams);

  renderPage();

  expect(await screen.findByText('BPT Futures Mount Maunganui')).toBeInTheDocument();
  expect(screen.getByText('Pool A')).toBeInTheDocument();
  expect(screen.queryByText('Round 1')).not.toBeInTheDocument();

  await userEvent.click(screen.getByRole('button', { name: /qualification/i }));
  expect(screen.getByText('Round 1')).toBeInTheDocument();

  await userEvent.click(screen.getByRole('button', { name: /^ranking$/i }));
  expect(screen.getByText('Thomas Reid')).toBeInTheDocument();

  await userEvent.click(screen.getByRole('button', { name: /^teams$/i }));
  expect(screen.getByText('Thomas Reid')).toBeInTheDocument();
});
```

- [ ] **Step 2: Run it and confirm it fails**

Run: `npm test -- TournamentDetailPage`
Expected: FAIL — module doesn't exist.

- [ ] **Step 3: Implement `TournamentDetailPage.tsx`**

```tsx
// src/features/tournamentDetail/TournamentDetailPage.tsx
import { useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import { useTournaments } from '../tournaments/useTournaments';
import { useTournamentMatches } from '../matches/useTournamentMatches';
import { useTournamentTeams } from '../teams/useTournamentTeams';
import ResultsList from '../matches/ResultsList';
import TeamsTable from '../teams/TeamsTable';
import RankingTable from '../teams/RankingTable';

const QUALIFICATION_ROUNDS = new Set(['Round 1', 'Round 2', 'Round 3']);

type Tab = 'results' | 'ranking' | 'teams';
type Phase = 'mainDraw' | 'qualification';

export default function TournamentDetailPage() {
  const { tournamentNo = '' } = useParams();
  const { data: tournaments } = useTournaments();
  const { data: matches, isLoading: matchesLoading, isError: matchesError } = useTournamentMatches(tournamentNo);
  const { data: teams, isLoading: teamsLoading, isError: teamsError } = useTournamentTeams(tournamentNo);

  const [tab, setTab] = useState<Tab>('results');
  const [phase, setPhase] = useState<Phase>('mainDraw');

  const tournament = tournaments?.find((t) => t.no === tournamentNo);

  const phaseMatches = useMemo(() => {
    if (!matches) return [];
    return matches.filter((m) =>
      phase === 'qualification' ? QUALIFICATION_ROUNDS.has(m.roundName) : !QUALIFICATION_ROUNDS.has(m.roundName)
    );
  }, [matches, phase]);

  return (
    <div>
      <h1 className="text-xl font-semibold mb-4">{tournament?.title ?? 'Tournament'}</h1>

      <div className="flex gap-2 mb-4">
        {(['results', 'ranking', 'teams'] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={`px-3 py-1.5 rounded ${tab === t ? 'bg-slate-900 text-white' : 'bg-slate-200'}`}
          >
            {t === 'results' ? 'Results' : t === 'ranking' ? 'Ranking' : 'Teams'}
          </button>
        ))}
      </div>

      {tab === 'results' && (
        <div>
          <div className="flex gap-2 mb-3">
            <button
              type="button"
              onClick={() => setPhase('mainDraw')}
              className={`px-2 py-1 text-sm rounded ${phase === 'mainDraw' ? 'bg-slate-700 text-white' : 'bg-slate-100'}`}
            >
              Main Draw
            </button>
            <button
              type="button"
              onClick={() => setPhase('qualification')}
              className={`px-2 py-1 text-sm rounded ${phase === 'qualification' ? 'bg-slate-700 text-white' : 'bg-slate-100'}`}
            >
              Qualification
            </button>
          </div>
          {matchesLoading && <p className="text-slate-500">Loading matches...</p>}
          {matchesError && <p className="text-red-600">Could not load matches.</p>}
          {matches && <ResultsList matches={phaseMatches} />}
        </div>
      )}

      {tab === 'ranking' && (
        <div>
          {teamsLoading && <p className="text-slate-500">Loading ranking...</p>}
          {teamsError && <p className="text-red-600">Could not load ranking.</p>}
          {teams && <RankingTable teams={teams} />}
        </div>
      )}

      {tab === 'teams' && (
        <div>
          {teamsLoading && <p className="text-slate-500">Loading teams...</p>}
          {teamsError && <p className="text-red-600">Could not load teams.</p>}
          {teams && <TeamsTable teams={teams} />}
        </div>
      )}
    </div>
  );
}
```

- [ ] **Step 4: Run the test and confirm it passes**

Run: `npm test -- TournamentDetailPage`
Expected: PASS.

- [ ] **Step 5: Wire the route**

In `src/router.tsx`:

```tsx
import TournamentDetailPage from './features/tournamentDetail/TournamentDetailPage';
// ...
{ path: '/tournament/:tournamentNo', element: <TournamentDetailPage /> },
```

- [ ] **Step 6: Run the full suite and commit**

```bash
npm test
git add -A
git commit -m "feat: tournament detail page with results/ranking/teams tabs"
```

---

### Task 10: Player adapter (search fields + detail)

**Files:**
- Modify: `src/api/types.ts` (add `PlayerSummary`, `PlayerDetail`)
- Create: `src/features/players/playerAdapter.ts`
- Test: `src/features/players/playerAdapter.test.ts`

**Interfaces:**
- Consumes: `visRequest`, `attr` from Task 3.
- Produces:
  - `interface PlayerSummary { no: string; firstName: string; lastName: string; federationCode: string; gender: 'M' | 'W' }`
  - `type PlayerDetail = PlayerSummary`
  - `fetchAllPlayerSummaries(): Promise<PlayerSummary[]>`
  - `fetchPlayer(playerNo: string): Promise<PlayerDetail>`

- [ ] **Step 1: Add types**

Append to `src/api/types.ts`:

```ts
export interface PlayerSummary {
  no: string;
  firstName: string;
  lastName: string;
  federationCode: string;
  gender: 'M' | 'W';
}

export type PlayerDetail = PlayerSummary;
```

- [ ] **Step 2: Write the failing adapter tests**

```ts
// src/features/players/playerAdapter.test.ts
import { test, expect, vi } from 'vitest';
import * as visClient from '../../api/visClient';
import { fetchAllPlayerSummaries, fetchPlayer } from './playerAdapter';

function elementsFrom(xml: string): Element[] {
  const doc = new DOMParser().parseFromString(xml, 'application/xml');
  return Array.from(doc.documentElement.children);
}

test('fetchAllPlayerSummaries parses the full player list', async () => {
  vi.spyOn(visClient, 'visRequest').mockResolvedValue(
    elementsFrom(`<Players><Player No="182395" FirstName="Gage" LastName="Basey" FederationCode="USA" Gender="0"/></Players>`)
  );

  const players = await fetchAllPlayerSummaries();

  expect(players).toEqual([{ no: '182395', firstName: 'Gage', lastName: 'Basey', federationCode: 'USA', gender: 'M' }]);
});

test('fetchPlayer requests a single player by No (not via Filter)', async () => {
  const spy = vi.spyOn(visClient, 'visRequest').mockResolvedValue(
    elementsFrom(`<Player No="182395" FirstName="Gage" LastName="Basey" FederationCode="USA" Gender="0"/>`)
  );

  const player = await fetchPlayer('182395');

  expect(player).toEqual({ no: '182395', firstName: 'Gage', lastName: 'Basey', federationCode: 'USA', gender: 'M' });
  expect(spy).toHaveBeenCalled();
});
```

- [ ] **Step 3: Run them and confirm they fail**

Run: `npm test -- playerAdapter`
Expected: FAIL — module doesn't exist.

- [ ] **Step 4: Implement `playerAdapter.ts`**

`GetPlayer` takes `No` as a direct request attribute rather than a `Filter` child, which `visRequest` doesn't support — so this adapter builds that one request manually instead of going through `visRequest`.

```ts
// src/features/players/playerAdapter.ts
import { visRequest, attr } from '../../api/visClient';
import type { PlayerSummary, PlayerDetail } from '../../api/types';

const SUMMARY_FIELDS = 'No FirstName LastName FederationCode Gender';
const VIS_BASE_URL = 'https://www.fivb.org/Vis2009/XmlRequest.asmx';

export async function fetchAllPlayerSummaries(): Promise<PlayerSummary[]> {
  const elements = await visRequest('GetPlayerList', SUMMARY_FIELDS);
  return elements.map(parsePlayer);
}

export async function fetchPlayer(playerNo: string): Promise<PlayerDetail> {
  const requestXml = `<Request Type='GetPlayer' No='${playerNo}' Fields='${SUMMARY_FIELDS}'/>`;
  const url = `${VIS_BASE_URL}/GetPlayer?Request=${encodeURIComponent(requestXml)}`;
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`VIS API request failed: ${response.status} ${response.statusText}`);
  }
  const text = await response.text();
  const doc = new DOMParser().parseFromString(text, 'application/xml');
  return parsePlayer(doc.documentElement);
}

function parsePlayer(el: Element): PlayerSummary {
  return {
    no: attr(el, 'No'),
    firstName: attr(el, 'FirstName'),
    lastName: attr(el, 'LastName'),
    federationCode: attr(el, 'FederationCode'),
    gender: attr(el, 'Gender') === '1' ? 'W' : 'M',
  };
}
```

- [ ] **Step 5: Run the tests and confirm they pass**

Run: `npm test -- playerAdapter`
Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "feat: player adapter for search list and single-player detail"
```

---

### Task 11: Local IndexedDB cached-index utility

**Files:**
- Create: `src/api/localIndex.ts`
- Test: `src/api/localIndex.test.ts`

**Interfaces:**
- Produces: `loadCachedIndex<T>(config: { dbName: string; storeName: string; version: number; fetchAll: () => Promise<T[]> }): Promise<T[]>` — checks IndexedDB for a previously stored list tagged with `version`; if the stored `version` matches, returns the cached array instantly; otherwise calls `fetchAll()`, stores the result plus the new `version`, and returns it.
- Consumes: native `indexedDB` global (polyfilled by `fake-indexeddb/auto` in tests).

This is what makes player search and player career history usable despite the two source lists being ~15–20MB: each is downloaded once per browser and reused until the VIS `Version` counter advances.

- [ ] **Step 1: Write the failing tests**

```ts
// src/api/localIndex.test.ts
import 'fake-indexeddb/auto';
import { test, expect, vi, beforeEach } from 'vitest';
import { loadCachedIndex } from './localIndex';

beforeEach(async () => {
  indexedDB = new IDBFactory();
});

test('fetches and stores the list on first load', async () => {
  const fetchAll = vi.fn().mockResolvedValue([{ id: 1 }, { id: 2 }]);

  const result = await loadCachedIndex({ dbName: 'test-db', storeName: 'items', version: 1, fetchAll });

  expect(result).toEqual([{ id: 1 }, { id: 2 }]);
  expect(fetchAll).toHaveBeenCalledTimes(1);
});

test('reuses the cached list when the version is unchanged', async () => {
  const fetchAll = vi.fn().mockResolvedValue([{ id: 1 }]);
  await loadCachedIndex({ dbName: 'test-db-2', storeName: 'items', version: 1, fetchAll });

  const result = await loadCachedIndex({ dbName: 'test-db-2', storeName: 'items', version: 1, fetchAll });

  expect(result).toEqual([{ id: 1 }]);
  expect(fetchAll).toHaveBeenCalledTimes(1);
});

test('refetches when the version changes', async () => {
  const fetchAllV1 = vi.fn().mockResolvedValue([{ id: 1 }]);
  await loadCachedIndex({ dbName: 'test-db-3', storeName: 'items', version: 1, fetchAll: fetchAllV1 });

  const fetchAllV2 = vi.fn().mockResolvedValue([{ id: 1 }, { id: 2 }]);
  const result = await loadCachedIndex({ dbName: 'test-db-3', storeName: 'items', version: 2, fetchAll: fetchAllV2 });

  expect(result).toEqual([{ id: 1 }, { id: 2 }]);
  expect(fetchAllV2).toHaveBeenCalledTimes(1);
});
```

- [ ] **Step 2: Run them and confirm they fail**

Run: `npm test -- localIndex`
Expected: FAIL — module doesn't exist.

- [ ] **Step 3: Implement `localIndex.ts`**

```ts
// src/api/localIndex.ts
interface CachedIndexConfig<T> {
  dbName: string;
  storeName: string;
  version: number;
  fetchAll: () => Promise<T[]>;
}

interface StoredEntry<T> {
  version: number;
  items: T[];
}

function openDb(dbName: string, storeName: string): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(dbName, 1);
    request.onupgradeneeded = () => {
      request.result.createObjectStore(storeName);
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function getEntry<T>(db: IDBDatabase, storeName: string): Promise<StoredEntry<T> | undefined> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readonly');
    const request = tx.objectStore(storeName).get('entry');
    request.onsuccess = () => resolve(request.result as StoredEntry<T> | undefined);
    request.onerror = () => reject(request.error);
  });
}

function putEntry<T>(db: IDBDatabase, storeName: string, entry: StoredEntry<T>): Promise<void> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    tx.objectStore(storeName).put(entry, 'entry');
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function loadCachedIndex<T>({ dbName, storeName, version, fetchAll }: CachedIndexConfig<T>): Promise<T[]> {
  const db = await openDb(dbName, storeName);
  const cached = await getEntry<T>(db, storeName);

  if (cached && cached.version === version) {
    return cached.items;
  }

  const items = await fetchAll();
  await putEntry(db, storeName, { version, items });
  return items;
}
```

- [ ] **Step 4: Run the tests and confirm they pass**

Run: `npm test -- localIndex`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "feat: IndexedDB-backed cached index utility for large flat lists"
```

---

### Task 12: Players search page

**Files:**
- Create: `src/features/players/usePlayerIndex.ts`
- Create: `src/features/players/PlayersSearchPage.tsx`
- Test: `src/features/players/PlayersSearchPage.test.tsx`
- Modify: `src/router.tsx`

**Interfaces:**
- Consumes: `fetchAllPlayerSummaries` (Task 10), `loadCachedIndex` (Task 11).
- Produces: `usePlayerIndex()` — TanStack Query hook wrapping `loadCachedIndex` for the player list (version pinned to a constant since `GetPlayerList`'s root `Version` attribute isn't currently read — see Step 3 note); page mounted at `/players` with a debounce-free client-side substring search over first name / last name / federation code once the index has loaded, with a loading indicator while the one-time download is in progress.

- [ ] **Step 1: Write the failing page test**

```tsx
// src/features/players/PlayersSearchPage.test.tsx
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { test, expect, vi } from 'vitest';
import * as playerAdapter from './playerAdapter';
import PlayersSearchPage from './PlayersSearchPage';

const players = [
  { no: '182395', firstName: 'Gage', lastName: 'Basey', federationCode: 'USA', gender: 'M' as const },
  { no: '178254', firstName: 'Solomon', lastName: 'Bushby', federationCode: 'AUS', gender: 'M' as const },
];

function renderPage() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <PlayersSearchPage />
      </MemoryRouter>
    </QueryClientProvider>
  );
}

test('shows a loading state, then filters players as the user types', async () => {
  vi.spyOn(playerAdapter, 'fetchAllPlayerSummaries').mockResolvedValue(players);
  renderPage();

  expect(screen.getByText(/loading player index/i)).toBeInTheDocument();

  await userEvent.type(await screen.findByLabelText(/search players/i), 'bushby');

  expect(screen.queryByText('Gage Basey')).not.toBeInTheDocument();
  expect(screen.getByText('Solomon Bushby')).toBeInTheDocument();
});
```

- [ ] **Step 2: Run it and confirm it fails**

Run: `npm test -- PlayersSearchPage`
Expected: FAIL — module doesn't exist.

- [ ] **Step 3: Implement `usePlayerIndex.ts`**

The player registry has no per-record change timestamp exposed via the fields we request, so this uses a fixed cache-buster string (`'v1'`) that we bump manually if the dataset ever needs to be forced to refresh; the `fetchAll` closure still hits the network the first time per browser.

```ts
// src/features/players/usePlayerIndex.ts
import { useQuery } from '@tanstack/react-query';
import { loadCachedIndex } from '../../api/localIndex';
import { fetchAllPlayerSummaries } from './playerAdapter';

const PLAYER_INDEX_VERSION = 1;

export function usePlayerIndex() {
  return useQuery({
    queryKey: ['playerIndex'],
    queryFn: () =>
      loadCachedIndex({
        dbName: 'fivb-explorer',
        storeName: 'playerIndex',
        version: PLAYER_INDEX_VERSION,
        fetchAll: fetchAllPlayerSummaries,
      }),
    staleTime: Infinity,
  });
}
```

- [ ] **Step 4: Implement `PlayersSearchPage.tsx`**

```tsx
// src/features/players/PlayersSearchPage.tsx
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { usePlayerIndex } from './usePlayerIndex';

export default function PlayersSearchPage() {
  const { data: players, isLoading, isError } = usePlayerIndex();
  const [query, setQuery] = useState('');

  const results = useMemo(() => {
    if (!players || query.trim().length < 2) return [];
    const q = query.trim().toLowerCase();
    return players
      .filter(
        (p) =>
          p.firstName.toLowerCase().includes(q) ||
          p.lastName.toLowerCase().includes(q) ||
          p.federationCode.toLowerCase().includes(q)
      )
      .slice(0, 50);
  }, [players, query]);

  if (isLoading) return <p className="py-8 text-center text-slate-500">Loading player index (one-time download, then cached)...</p>;
  if (isError) return <p className="py-8 text-center text-red-600">Could not load the player index. Please retry.</p>;

  return (
    <div>
      <h1 className="text-xl font-semibold mb-4">Players</h1>
      <input
        type="search"
        placeholder="Search by name or federation (min 2 characters)..."
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        className="border rounded px-3 py-1.5 w-full max-w-md mb-4"
        aria-label="Search players"
      />
      <ul className="divide-y">
        {results.map((p) => (
          <li key={p.no} className="py-2">
            <Link to={`/players/${p.no}`} className="text-blue-700 hover:underline">
              {p.firstName} {p.lastName}
            </Link>
            <span className="text-slate-500 ml-2">{p.federationCode}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
```

- [ ] **Step 5: Run the test and confirm it passes**

Run: `npm test -- PlayersSearchPage`
Expected: PASS.

- [ ] **Step 6: Wire the route**

In `src/router.tsx`:

```tsx
import PlayersSearchPage from './features/players/PlayersSearchPage';
// ...
{ path: '/players', element: <PlayersSearchPage /> },
```

- [ ] **Step 7: Run the full suite and commit**

```bash
npm test
git add -A
git commit -m "feat: players search page backed by cached player index"
```

---

### Task 13: Player career history

**Files:**
- Create: `src/features/players/careerAdapter.ts`
- Test: `src/features/players/careerAdapter.test.ts`
- Create: `src/features/players/usePlayerCareer.ts`

**Interfaces:**
- Consumes: `loadCachedIndex` (Task 11), `visRequest`/`attr` (Task 3), `fetchAllTournaments` (Task 5).
- Produces:
  - `interface TeamRosterEntry { noTournament: string; noPlayer1: string; noPlayer2: string }`
  - `fetchAllTeamRosterEntries(): Promise<TeamRosterEntry[]>` — the ~20MB minimal-field `GetBeachTeamList` fetch, cached via `loadCachedIndex`.
  - `interface CareerEntry { tournament: Tournament; partnerNo: string }`
  - `getPlayerCareerEntries(playerNo: string, roster: TeamRosterEntry[], tournaments: Tournament[]): CareerEntry[]` — pure function cross-referencing the roster against the tournament list for one player, newest season first.
  - `usePlayerCareer(playerNo: string)` — combines `usePlayerIndex`-style cached roster loading with `useTournaments`, exposing `{ data: CareerEntry[] | undefined, isLoading, isError }`.

- [ ] **Step 1: Write the failing tests**

```ts
// src/features/players/careerAdapter.test.ts
import { test, expect, vi } from 'vitest';
import * as visClient from '../../api/visClient';
import { fetchAllTeamRosterEntries, getPlayerCareerEntries } from './careerAdapter';
import type { Tournament } from '../../api/types';

test('fetchAllTeamRosterEntries parses the minimal roster list', async () => {
  const doc = new DOMParser().parseFromString(
    `<BeachTeams><BeachTeam No="1" NoTournament="8940" NoPlayer1="182395" NoPlayer2="182396"/></BeachTeams>`,
    'application/xml'
  );
  vi.spyOn(visClient, 'visRequest').mockResolvedValue(Array.from(doc.documentElement.children));

  const roster = await fetchAllTeamRosterEntries();

  expect(roster).toEqual([{ noTournament: '8940', noPlayer1: '182395', noPlayer2: '182396' }]);
});

test('getPlayerCareerEntries finds every tournament a player appears in, regardless of partner, newest season first', () => {
  const roster = [
    { noTournament: '1', noPlayer1: '182395', noPlayer2: '182396' },
    { noTournament: '2', noPlayer1: '999999', noPlayer2: '182395' },
    { noTournament: '3', noPlayer1: '111111', noPlayer2: '222222' },
  ];
  const tournaments: Tournament[] = [
    { no: '1', code: 'A', title: 'Old', season: 2024, startDate: '2024-01-01', gender: 'M', countryName: 'X', category: 'Other' },
    { no: '2', code: 'B', title: 'New', season: 2026, startDate: '2026-01-01', gender: 'M', countryName: 'Y', category: 'Future' },
    { no: '3', code: 'C', title: 'NotPlayed', season: 2025, startDate: '2025-01-01', gender: 'M', countryName: 'Z', category: 'Other' },
  ];

  const entries = getPlayerCareerEntries('182395', roster, tournaments);

  expect(entries).toEqual([
    { tournament: tournaments[1], partnerNo: '999999' },
    { tournament: tournaments[0], partnerNo: '182396' },
  ]);
});
```

- [ ] **Step 2: Run them and confirm they fail**

Run: `npm test -- careerAdapter`
Expected: FAIL — module doesn't exist.

- [ ] **Step 3: Implement `careerAdapter.ts`**

```ts
// src/features/players/careerAdapter.ts
import { visRequest, attr } from '../../api/visClient';
import type { Tournament } from '../../api/types';

export interface TeamRosterEntry {
  noTournament: string;
  noPlayer1: string;
  noPlayer2: string;
}

export interface CareerEntry {
  tournament: Tournament;
  partnerNo: string;
}

export async function fetchAllTeamRosterEntries(): Promise<TeamRosterEntry[]> {
  const elements = await visRequest('GetBeachTeamList', 'No NoTournament NoPlayer1 NoPlayer2');
  return elements.map((el) => ({
    noTournament: attr(el, 'NoTournament'),
    noPlayer1: attr(el, 'NoPlayer1'),
    noPlayer2: attr(el, 'NoPlayer2'),
  }));
}

export function getPlayerCareerEntries(
  playerNo: string,
  roster: TeamRosterEntry[],
  tournaments: Tournament[]
): CareerEntry[] {
  const tournamentByNo = new Map(tournaments.map((t) => [t.no, t]));

  const entries: CareerEntry[] = [];
  for (const entry of roster) {
    let partnerNo: string | null = null;
    if (entry.noPlayer1 === playerNo) partnerNo = entry.noPlayer2;
    else if (entry.noPlayer2 === playerNo) partnerNo = entry.noPlayer1;
    if (partnerNo === null) continue;

    const tournament = tournamentByNo.get(entry.noTournament);
    if (!tournament) continue;

    entries.push({ tournament, partnerNo });
  }

  return entries.sort((a, b) => b.tournament.season - a.tournament.season);
}
```

- [ ] **Step 4: Run the tests and confirm they pass**

Run: `npm test -- careerAdapter`
Expected: PASS.

- [ ] **Step 5: Add `usePlayerCareer.ts`**

```ts
// src/features/players/usePlayerCareer.ts
import { useQuery } from '@tanstack/react-query';
import { loadCachedIndex } from '../../api/localIndex';
import { fetchAllTeamRosterEntries, getPlayerCareerEntries } from './careerAdapter';
import { useTournaments } from '../tournaments/useTournaments';

const ROSTER_INDEX_VERSION = 1;

export function usePlayerCareer(playerNo: string) {
  const { data: tournaments, isLoading: tournamentsLoading, isError: tournamentsError } = useTournaments();
  const rosterQuery = useQuery({
    queryKey: ['teamRoster'],
    queryFn: () =>
      loadCachedIndex({
        dbName: 'fivb-explorer',
        storeName: 'teamRoster',
        version: ROSTER_INDEX_VERSION,
        fetchAll: fetchAllTeamRosterEntries,
      }),
    staleTime: Infinity,
  });

  const isLoading = tournamentsLoading || rosterQuery.isLoading;
  const isError = tournamentsError || rosterQuery.isError;

  const data =
    tournaments && rosterQuery.data
      ? getPlayerCareerEntries(playerNo, rosterQuery.data, tournaments)
      : undefined;

  return { data, isLoading, isError };
}
```

- [ ] **Step 6: Run the full suite and commit**

```bash
npm test
git add -A
git commit -m "feat: player career history via cached team-roster index"
```

---

### Task 14: Player profile page

**Files:**
- Create: `src/features/players/PlayerProfilePage.tsx`
- Test: `src/features/players/PlayerProfilePage.test.tsx`
- Modify: `src/router.tsx`

**Interfaces:**
- Consumes: `fetchPlayer` (Task 10), `usePlayerCareer` (Task 13).
- Produces: page mounted at `/players/:playerNo` showing player bio and a career table (season, tournament, partner, rank, points) linking each row to `/tournament/:no`.

- [ ] **Step 1: Write the failing test**

```tsx
// src/features/players/PlayerProfilePage.test.tsx
import { render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { test, expect, vi } from 'vitest';
import * as playerAdapter from './playerAdapter';
import * as careerAdapter from './careerAdapter';
import * as tournamentAdapter from '../tournaments/tournamentAdapter';
import PlayerProfilePage from './PlayerProfilePage';
import type { Tournament } from '../../api/types';

const tournament: Tournament = {
  no: '8940', code: 'MNZL2026', title: 'BPT Futures Mount Maunganui', season: 2026,
  startDate: '2026-02-05', gender: 'M', countryName: 'New Zealand', category: 'Future',
};

function renderPage() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={['/players/182395']}>
        <Routes>
          <Route path="/players/:playerNo" element={<PlayerProfilePage />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>
  );
}

test('shows player bio and career history', async () => {
  vi.spyOn(playerAdapter, 'fetchPlayer').mockResolvedValue({
    no: '182395', firstName: 'Gage', lastName: 'Basey', federationCode: 'USA', gender: 'M',
  });
  vi.spyOn(tournamentAdapter, 'fetchAllTournaments').mockResolvedValue([tournament]);
  vi.spyOn(careerAdapter, 'fetchAllTeamRosterEntries').mockResolvedValue([
    { noTournament: '8940', noPlayer1: '182395', noPlayer2: '182396' },
  ]);

  renderPage();

  expect(await screen.findByText('Gage Basey')).toBeInTheDocument();
  expect(screen.getByText('USA')).toBeInTheDocument();
  expect(await screen.findByText('BPT Futures Mount Maunganui')).toBeInTheDocument();
});
```

- [ ] **Step 2: Run it and confirm it fails**

Run: `npm test -- PlayerProfilePage`
Expected: FAIL — module doesn't exist.

- [ ] **Step 3: Implement `PlayerProfilePage.tsx`**

```tsx
// src/features/players/PlayerProfilePage.tsx
import { useParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { fetchPlayer } from './playerAdapter';
import { usePlayerCareer } from './usePlayerCareer';

export default function PlayerProfilePage() {
  const { playerNo = '' } = useParams();
  const { data: player, isLoading: playerLoading, isError: playerError } = useQuery({
    queryKey: ['player', playerNo],
    queryFn: () => fetchPlayer(playerNo),
    enabled: Boolean(playerNo),
  });
  const { data: career, isLoading: careerLoading, isError: careerError } = usePlayerCareer(playerNo);

  if (playerLoading) return <p className="py-8 text-center text-slate-500">Loading player...</p>;
  if (playerError || !player) return <p className="py-8 text-center text-red-600">Could not load this player.</p>;

  return (
    <div>
      <h1 className="text-xl font-semibold">{player.firstName} {player.lastName}</h1>
      <p className="text-slate-500 mb-4">{player.federationCode}</p>

      <h2 className="text-lg font-semibold mb-2">Career history</h2>
      {careerLoading && <p className="text-slate-500">Loading career history (one-time index download, then cached)...</p>}
      {careerError && <p className="text-red-600">Could not load career history.</p>}
      {career && career.length === 0 && <p className="text-slate-500">No tournament history found.</p>}
      {career && career.length > 0 && (
        <table className="w-full text-sm border-collapse">
          <thead>
            <tr className="text-left border-b">
              <th className="py-2">Season</th>
              <th>Tournament</th>
              <th>Country</th>
            </tr>
          </thead>
          <tbody>
            {career.map((entry) => (
              <tr key={entry.tournament.no} className="border-b">
                <td className="py-2">{entry.tournament.season}</td>
                <td>
                  <Link to={`/tournament/${entry.tournament.no}`} className="text-blue-700 hover:underline">
                    {entry.tournament.title}
                  </Link>
                </td>
                <td>{entry.tournament.countryName}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
```

- [ ] **Step 4: Run the test and confirm it passes**

Run: `npm test -- PlayerProfilePage`
Expected: PASS.

- [ ] **Step 5: Wire the route**

In `src/router.tsx`:

```tsx
import PlayerProfilePage from './features/players/PlayerProfilePage';
// ...
{ path: '/players/:playerNo', element: <PlayerProfilePage /> },
```

- [ ] **Step 6: Run the full suite and commit**

```bash
npm test
git add -A
git commit -m "feat: player profile page with bio and career history"
```

---

### Task 15: Rankings page

**Files:**
- Create: `src/features/rankings/RankingsPage.tsx`
- Test: `src/features/rankings/RankingsPage.test.tsx`
- Modify: `src/router.tsx`

**Interfaces:**
- Consumes: `useTournaments` (Task 5), `useTournamentTeams` + `RankingTable` (Task 8).
- Produces: page mounted at `/rankings` — lets the user pick a season, category, and gender (reusing the same filter primitives as Home), lists matching tournaments, and shows the selected tournament's `RankingTable` inline. This is a thin, honest convenience view (VIS exposes no standalone aggregate world-ranking endpoint that worked during verification — see the "Known risk" note in the spec), not a fabricated cross-tournament ranking algorithm.

- [ ] **Step 1: Write the failing test**

```tsx
// src/features/rankings/RankingsPage.test.tsx
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { test, expect, vi } from 'vitest';
import * as tournamentAdapter from '../tournaments/tournamentAdapter';
import * as teamAdapter from '../teams/teamAdapter';
import RankingsPage from './RankingsPage';
import type { Tournament, Team } from '../../api/types';

const tournaments: Tournament[] = [
  { no: '8940', code: 'MNZL2026', title: 'BPT Futures Mount Maunganui', season: 2026, startDate: '2026-02-05', gender: 'M', countryName: 'New Zealand', category: 'Future' },
];
const teams: Team[] = [
  { no: 't1', noTournament: '8940', player1No: 'p1', player2No: 'p2', player1Name: 'Thomas Reid', player2Name: 'Bradley Fuller', federationCode: 'NZL', rank: 1, earnedPoints: 400 },
];

function renderPage() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <RankingsPage />
      </MemoryRouter>
    </QueryClientProvider>
  );
}

test('lets the user pick a tournament and shows its ranking', async () => {
  vi.spyOn(tournamentAdapter, 'fetchAllTournaments').mockResolvedValue(tournaments);
  vi.spyOn(teamAdapter, 'fetchTournamentTeams').mockResolvedValue(teams);

  renderPage();

  const select = await screen.findByLabelText(/tournament/i);
  await userEvent.selectOptions(select, '8940');

  expect(await screen.findByText('Thomas Reid / Bradley Fuller')).toBeInTheDocument();
});
```

- [ ] **Step 2: Run it and confirm it fails**

Run: `npm test -- RankingsPage`
Expected: FAIL — module doesn't exist.

- [ ] **Step 3: Implement `RankingsPage.tsx`**

```tsx
// src/features/rankings/RankingsPage.tsx
import { useState } from 'react';
import { useTournaments } from '../tournaments/useTournaments';
import { useTournamentTeams } from '../teams/useTournamentTeams';
import RankingTable from '../teams/RankingTable';

export default function RankingsPage() {
  const { data: tournaments, isLoading, isError } = useTournaments();
  const [selected, setSelected] = useState('');
  const { data: teams } = useTournamentTeams(selected);

  if (isLoading) return <p className="py-8 text-center text-slate-500">Loading tournaments...</p>;
  if (isError) return <p className="py-8 text-center text-red-600">Could not load tournaments.</p>;

  const sorted = [...(tournaments ?? [])].sort((a, b) => b.season - a.season || a.title.localeCompare(b.title));

  return (
    <div>
      <h1 className="text-xl font-semibold mb-4">Rankings</h1>
      <select
        value={selected}
        onChange={(e) => setSelected(e.target.value)}
        className="border rounded px-2 py-1.5 mb-4"
        aria-label="Tournament"
      >
        <option value="">Select a tournament...</option>
        {sorted.map((t) => (
          <option key={t.no} value={t.no}>{t.season} — {t.title} ({t.gender})</option>
        ))}
      </select>
      {selected && teams && <RankingTable teams={teams} />}
    </div>
  );
}
```

- [ ] **Step 4: Run the test and confirm it passes**

Run: `npm test -- RankingsPage`
Expected: PASS.

- [ ] **Step 5: Wire the route**

In `src/router.tsx`:

```tsx
import RankingsPage from './features/rankings/RankingsPage';
// ...
{ path: '/rankings', element: <RankingsPage /> },
```

- [ ] **Step 6: Run the full suite and commit**

```bash
npm test
git add -A
git commit -m "feat: rankings page"
```

---

### Task 16: Final wiring, README, manual verification

**Files:**
- Create: `README.md`
- Modify: `src/router.tsx` (remove any leftover placeholder elements)

**Interfaces:**
- Consumes: everything from Tasks 1–15.
- Produces: a documented, fully wired app ready for `npm run dev`.

- [ ] **Step 1: Confirm no placeholder route elements remain**

Read `src/router.tsx` and verify every route points at a real page component (`HomePage`, `TournamentDetailPage`, `PlayersSearchPage`, `PlayerProfilePage`, `RankingsPage`) — no `<div>...placeholder</div>` left over from Task 2.

- [ ] **Step 2: Write `README.md`**

```markdown
# FIVB Tournament Explorer

A static React app for browsing FIVB beach volleyball tournaments, results,
and player history, backed directly by the public FIVB VIS API — no
backend required.

## Development

\`\`\`bash
npm install
npm run dev
\`\`\`

## Testing

\`\`\`bash
npm test
\`\`\`

## Build

\`\`\`bash
npm run build
\`\`\`

Outputs a static `dist/` folder deployable to any static host (Vercel,
Netlify, GitHub Pages, etc.) — no server-side code needed.

## Notes on the data source

All data comes from `https://www.fivb.org/Vis2009/XmlRequest.asmx`, FIVB's
public, unauthenticated, CORS-enabled VIS API. Filtering on the tournament
and player list endpoints is done client-side, since no server-side filter
attribute was found to work reliably for those two endpoints during
development. Category tags (Elite16/Challenge/Future/CEV/Snow) are inferred
from tournament titles, since the API exposes no dedicated category field.
```

- [ ] **Step 3: Run the full test suite one more time**

Run: `npm test`
Expected: all tests pass.

- [ ] **Step 4: Build the production bundle**

Run: `npm run build`
Expected: succeeds with no TypeScript errors.

- [ ] **Step 5: Manual verification with the dev server**

Run: `npm run dev`, then in a browser (or the Browser tool):
1. Home page loads the tournament calendar, filter by season/category/gender, and search by name — confirm the list updates.
2. Click a tournament — confirm Results/Ranking/Teams tabs work and Main Draw/Qualification toggle shows different matches; expand a match row to see set scores.
3. Go to Players, search a known player (e.g. "Basey") — confirm the one-time index load completes and the result appears; click into their profile — confirm bio and career history render, and a career row links back to that tournament.
4. Go to Rankings, pick a tournament — confirm the ranking table renders.

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "docs: add README and finish wiring the app"
```

---

## Self-review notes

- **Spec coverage:** Home/filter/search (Task 6), tournament results+ranking+teams (Tasks 7–9), player search (Task 12), player history (Tasks 13–14), no-backend/CORS architecture (Task 3 + throughout), error/empty states (every page task), testing (every task has a Vitest/RTL test) — all spec sections are covered. Rankings page (spec's optional `/rankings`) is covered by Task 15, deliberately scoped down from a fabricated aggregate algorithm to a real, verified data view, with the reasoning stated inline.
- **Placeholder scan:** no TBD/TODO markers; every step has concrete code or an exact command.
- **Type consistency:** `Tournament`, `Match`, `Team`, `PlayerSummary`/`PlayerDetail`, `TeamRosterEntry`, `CareerEntry` are each defined once (Tasks 5/7/8/10/13) and reused with identical field names in every later task/test.
- **Scope:** single cohesive app, no independent subsystems requiring separate plans.
