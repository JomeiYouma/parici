# Parici

Single-page web app for finding concerts, exhibitions, shows and outings in
Paris, powered by the City of Paris open data events calendar.

**Live site:** https://parici-murex.vercel.app

[![CI](https://github.com/JomeiYouma/parici/actions/workflows/ci.yml/badge.svg)](https://github.com/JomeiYouma/parici/actions/workflows/ci.yml)

The interface is in French.

## Features

- **Instant search** (300 ms debounce) on title and description.
- **Filters** by category, price (free / paid) and arrondissement.
- **The URL is the source of truth**: every search can be shared, survives a
  refresh and works with the browser's back / forward buttons.
- **Favorites** stored locally (no account), with optimistic updates.
- **Event detail page** (`/event/:id`) with accessibility information.
- **AI search** *(optional)*: describe what you feel like doing in plain
  language and an LLM turns it into **filters**; the events shown are always
  real data.
- **Animated hero**: an Eiffel Tower (real SVG) breaks apart on scroll,
  disabled under `prefers-reduced-motion`.
- **Mobile first**: fluid grid, filters in a bottom sheet, touch targets of at
  least 44 px.
- **Accessibility**: Radix primitives, keyboard navigation, AA contrast.
- **Legal pages**: legal notice and privacy policy.

## Stack

| Area              | Choice                                                         |
| ----------------- | -------------------------------------------------------------- |
| Build / language  | [Vite](https://vite.dev) · React 19 · TypeScript (`strict`)    |
| Data              | [TanStack Query](https://tanstack.com/query) (cache, retry)    |
| Routing / state   | [React Router](https://reactrouter.com) v7 (URL = source of truth) |
| Favorites         | [Zustand](https://zustand.docs.pmnd.rs) (persisted to localStorage) |
| UI                | [Tailwind CSS v4](https://tailwindcss.com) · Radix primitives kept in the repo |
| Animation         | [Motion](https://motion.dev)                                   |
| Tests             | [Vitest](https://vitest.dev) · Testing Library                 |

## Data source

[**"Que faire à Paris ?"**](https://opendata.paris.fr/explore/dataset/que-faire-a-paris-/),
the City of Paris participatory events calendar, served by the Opendatasoft
Explore v2.1 API (CORS enabled, **no key required**, GET/JSON, ODSQL queries).

Components **never** consume the raw API response: an adapter layer (`mapper`)
turns `apiEvent` into `DomainEvent`. It is the project's anti-corruption layer,
the single place to change if the City renames a field.

## Architecture and data flow

**Feature-based** layout:

```
api/                    Vercel serverless function (AI search, optional)
src/
├─ app/                 providers (QueryClient, Router), layout, routing, Seo
├─ features/
│  ├─ events/           api · mapper · types · hooks · filters · components (incl. Hero)
│  ├─ favorites/        persisted Zustand store + favorite button
│  └─ ai/               client + AI search field (wish → filters)
├─ pages/               Home, EventDetail, Favorites, legal pages, NotFound
├─ shared/
│  ├─ ui/               design system (Button, Badge, Dialog, Select…)
│  └─ lib/              HTTP client, stripHtml, utils, shared hooks
└─ test/                Vitest setup
```

Flow of a search or filter change:

```
input / filter
   └─▶ 300 ms debounce
        └─▶ setSearchParams  (the URL becomes the source of truth)
             └─▶ useEvents reads the params → builds the ODSQL query + cache key
                  └─▶ TanStack Query  (stale-while-revalidate cache, retry, dedup)
                       └─▶ mapper  apiEvent → DomainEvent
                            └─▶ EventList  (explicit states: skeleton / error / empty)
```

**Favorites** follow a separate flow with no network: `toggle(event)` writes
synchronously to the Zustand store (persisted to `localStorage`), so the UI
reacts immediately.

## Run locally

Requires **Node ≥ 20**.

```bash
npm install      # install dependencies
npm run dev      # development server (http://localhost:5173)
```

| Script                 | Purpose                                      |
| ---------------------- | -------------------------------------------- |
| `npm run dev`          | Development server (HMR)                     |
| `npm run build`        | Typecheck + production build in `dist/`      |
| `npm run preview`      | Serve the production build locally          |
| `npm run lint`         | ESLint                                       |
| `npm run typecheck`    | Type checking (no emit)                      |
| `npm run test`         | Tests in watch mode                          |
| `npm run test:run`     | Tests once (used in CI)                      |
| `npm run format`       | Format with Prettier                         |
| `npm run format:check` | Check formatting with Prettier               |

## Tests

Focused on the critical logic (pure, no network):

- `mapper.test.ts`: the anti-corruption layer (HTML cleanup, arrondissement,
  `0,0` coordinates, tags, free events).
- `filters.test.ts`: parsing / serialising the filters in the URL.
- `api.test.ts`: building the ODSQL `where` clause.
- `store.test.ts`: toggling favorites.

```bash
npm run test:run
```

## Continuous integration

[GitHub Actions CI](.github/workflows/ci.yml) runs on every push and pull
request to `main`: `npm ci` → **lint** → **typecheck** → **tests** → **build**.

## Deployment

### Vercel (production)

The app is deployed on **Vercel** through its Git integration: `main` goes to
production and every pull request gets a preview URL. The SPA rewrite needed
for `/event/:id` lives in [`vercel.json`](./vercel.json). CI validates the
code, Vercel's Git integration handles delivery (no secret to manage).

### Docker (static Nginx image)

A multi-stage [`Dockerfile`](./Dockerfile) (Node build → Nginx runtime) is
included:

```bash
docker build -t parici .
docker run --rm -p 8080:80 parici   # http://localhost:8080
```

## AI search (optional)

The serverless function [`api/ai-search.ts`](./api/ai-search.ts) turns a
plain-language wish ("un concert gratuit ce week-end") into **structured
filters**, which are then applied to the real Paris API. The LLM **never
invents an event**: it only produces filters, and the server clamps them
before answering.

- **The OpenAI key stays on the server** (`OPENAI_API_KEY` environment variable
  on Vercel) and is never exposed to the browser. This is the one deliberate
  exception to the "front end only" architecture.
- **Without a key the app works normally**: the AI search shows a "not
  configured" message, so the default deployment needs no secret.
- To enable it, add `OPENAI_API_KEY` to the Vercel environment variables (see
  [`.env.example`](./.env.example)). To hide the UI, set `VITE_AI_ENABLED=false`.

> Locally, `npm run dev` does not serve the `/api` functions; use `vercel dev`
> to test them.

## Accessibility and SEO

- Semantic HTML, Radix primitives (ARIA / focus), keyboard navigation, skip
  link, AA contrast, `alt` text on images, `prefers-reduced-motion` honoured.
- SEO: the known limit of a client-rendered SPA, mitigated with per-page
  dynamic meta tags (title / description through a small in-house hook), clean
  URLs and a semantic structure. A real production version would move to
  SSG/SSR.

## Context

Personal project built in a limited time frame. The design decisions are
documented in [`docs/DEMARCHE.md`](./docs/DEMARCHE.md).

## License and credits

Code under the [MIT](./LICENSE) license.
Data: ["Que faire à Paris ?"](https://opendata.paris.fr/explore/dataset/que-faire-a-paris-/),
City of Paris, under the **ODbL** license.
