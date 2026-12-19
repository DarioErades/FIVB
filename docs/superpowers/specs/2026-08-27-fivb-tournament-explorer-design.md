# FIVB Beach Volleyball Tournament Explorer — Design

## Goal

A modern, fully client-side web app that replicates and improves on
https://fivb.12ndr.at: browse all FIVB beach volleyball tournaments (Beach
Pro Tour, CEV, other international tournaments, national tours, snow
volleyball), see matches and results, filter/search tournaments, and look
up a player's career history.

## Data source

The public FIVB VIS API (`https://www.fivb.org/Vis2009/XmlRequest.asmx`)
is unauthenticated and CORS-enabled (`access-control-allow-origin: *`),
verified directly:

- `GetBeachTournamentList` — ~9,270 tournaments, seasons ~2010–2028+,
  fields include `No`, `Title`, `Code`, `Season`, `StartDate`, `EndDate`,
  `Gender`, `Type`.
- `GetBeachMatchList` (filter `TournamentNo`) — match list with teams,
  set scores, date/time, court, duration.
- `GetPlayerList` / `GetPlayer` (filter `No`) — ~130,964 players, shared
  indoor+beach registry.
- Team/ranking data per tournament is present in the same match/team
  list responses used by the reference site.

No backend or proxy is required — the app fetches VIS directly from the
browser. This also means no API keys to manage and no server to host.

**Known risk:** some endpoints used by the reference site's own backend
(e.g. `GetBeachTournamentRanking`) returned `NotInNewFormat` errors during
probing and need a slightly different request shape (likely additional
filter fields or a phase parameter). This is a resolvable implementation
detail, not a blocker — the fallback is deriving standings from the match
list itself (win/loss + placement already implied by round names), which
the reference site's ranking tables also mirror.

## Stack

- **React 18 + TypeScript + Vite** — SPA, fast dev/build.
- **Tailwind CSS** — styling.
- **React Router** — client-side routing.
- **TanStack Query (react-query)** — data fetching, caching, retries,
  loading/error state, avoids hand-rolled cache logic.
- **Vitest + React Testing Library** — unit/component tests.

Fully static output; deployable to any static host (Vercel, Netlify,
GitHub Pages) with zero server-side code.

## Data layer

A small typed VIS client:

1. Builds `<Request Type='...' Fields='...'>...</Request>` XML, URL-encodes
   it as the `Request` query param.
2. Fetches from `https://www.fivb.org/Vis2009/XmlRequest.asmx/<Endpoint>`.
3. Parses the XML response via `DOMParser` into typed domain objects
   (`Tournament`, `Match`, `Team`, `Player`).
4. Wrapped in TanStack Query hooks (`useTournaments`, `useTournamentMatches`,
   `usePlayerSearch`, `usePlayer`, etc.) — each with its own cache key and
   stale time (tournament list cached long-lived since it changes rarely
   intraday; match data for live/recent tournaments refetched more often).

Category/type-code mapping (Elite16, Challenge, Future, CEV, International,
National Tour, Snow) is derived from the `Type` field returned by
`GetBeachTournamentList`, mirroring the reference site's category tabs.

## Pages

- **`/` — Calendar/Home**: tournament table grouped/sortable by date,
  filterable by season, category (multi-select), gender, and free-text
  search (tournament name or country); quick "last/this/next week"
  buttons like the reference site.
- **`/tournament/:no`**: tabs for Results — Main Draw / Qualification,
  grouped by round (Pools → R12 → QF → SF → Finals) — Ranking, and Teams.
  Each match row expands inline to show set-by-set scores, court, and
  duration (no separate page needed, data already present in the match
  list response).
- **`/players`**: search-as-you-type over the player registry (debounced
  client-side filter against a cached/paged player list, or per-keystroke
  API filter if the list proves too large to hold in memory).
- **`/players/:id`**: player profile — full match/tournament history
  across seasons, partner history, career progression.
- **`/rankings`**: current-season ranking board, filterable by
  category/gender, built from tournament results if the dedicated ranking
  endpoint proves unreliable.

## Error handling

- Network/API failures: TanStack Query retry with exponential backoff;
  friendly inline error state with a manual retry button.
- Malformed/unexpected XML: parsing guarded per-field with safe defaults;
  never throws past the adapter boundary.
- No results for current filters/search: explicit empty state, not a
  blank table.

## Testing

- Vitest unit tests for the XML → typed object adapters (highest risk
  surface, since the API is undocumented).
- React Testing Library tests for filter/search/category logic.
- Manual browser verification (via the dev server) of the core flows:
  home filter + search, tournament detail with results/ranking/teams,
  player search + profile.

## Out of scope (for this iteration)

- Live score push updates (the reference site has a separate `/livescore`
  page/socket — can be a later addition).
- User accounts, favorites, notifications.
- Server-side rendering or SEO optimization.
