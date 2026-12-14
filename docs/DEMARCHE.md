# Approach and technical decisions

> Log of the project's design choices, written down as the thinking went along.
> Goal: make every decision traceable and defensible rather than accidental.

## 0. Scope

Before writing a line of code, three structuring trade-offs were settled:

- **Architecture**: a pure React front end consuming a public API directly,
  with no backend. Justified by the scope (read-only open data) and the time
  available, provided a CORS-compatible API with no key could be found.
- **Quality focus**: code quality and front-end architecture, design / UX, and
  the CI/CD pipeline.
- **Scope**: a deliberately narrow, prioritised MVP, accepting that it will not
  be finished; what matters is the consistency of the choices.

## 1. Data and storage

**Decision: single source = "Que faire à Paris ?" (Opendatasoft Explore v2.1 API).**

The API's fit with a front-end-only architecture was checked as a
prerequisite: cross-domain access through CORS, no API key, GET method, JSON
responses, and the ODSQL query language for filtering and facets. These
properties make a backend or proxy unnecessary.

**Known empirical caveats.** Inspecting the dataset (~3,300 records) revealed
two limits, both handled:

- The `date_start` / `date_end` fields are **often `null`**. A strict
  "upcoming events" filter would empty the list, so the default sort is
  `updated_at desc` (editorial freshness) and the date label prefers the
  `date_description` field provided by the source.
- The dataset covers **Greater Paris** (some `address_zipcode` values are
  `75000`) and some coordinates are `0,0` (an "empty" value): the mapper drops
  those coordinates and only derives the arrondissement for `75001`–`75020`.

**Decision: no database.** Since the data is read-only and maintained at the
source, "storage" comes down to:
- a **client cache** managed by TanStack Query (dedup, stale-while-revalidate, retry);
- **favorites** in `localStorage` (a local preference, no user account).

**Decision: an adapter layer (mapper) `apiEvent -> DomainEvent`.** Open data is
heterogeneous; isolating the domain behind a typed mapper avoids coupling the UI
to an unstable source. A single place to change if the source schema changes.

## 2. Front-end architecture

**Decision: the URL is the source of truth for state.** Search and filters live
in the `searchParams` (React Router), not in global React state. Direct
consequences: a search can be shared with a plain link, the state survives a
refresh, and back / forward navigation comes for free.

**Chosen flow** (action → effect → render):
input/filter → 300 ms debounce → `setSearchParams` → `useEvents` builds the
ODSQL query and the cache key → TanStack Query serves the cache or `fetch`es →
the mapper normalises → `EventList` renders with explicit
`loading / error / empty` states.

**Decision: favorites as a separate flow.** `toggleFavorite` writes to a
persisted Zustand store, with an optimistic update for immediate feedback. No
network call.

**Feature-based layout** (`features/events`, `features/favorites`, `shared/ui`,
`shared/lib`, `app`) to keep a clean API / domain / UI split.

## 3. Visual identity

The direction was first framed by an editorial stance (the spirit of a Parisian
cultural poster: paper background, serif/sans contrast, a single vivid accent),
then settled on the **"Summer Sorbet"** palette, better suited to the festive
tone of an events app.

**Decision: give each colour a single role** (five uncontrolled vivid hues =
visual noise):
- Regal Navy `#083d77` → text;
- Beige `#ebebd3` → background;
- Magenta Bloom `#da4167` → accent / CTA / favorite;
- Coral Glow `#f78764` → category tags, hovers;
- Royal Gold `#f4d35e` → highlights ("Gratuit" badge, featured items).

**Decision: contrast rules built into the design system** (a11y):
- magenta with white text only for large text (≥ 16 px / 500), otherwise dark
  magenta `#c5395c`;
- gold and coral always take navy text, never white.

**Typography:** Fraunces (headings) + Inter (UI/body); the serif/sans contrast
carries the identity.

## 4. Landing / hero

**Decision: a full-screen hero with scroll-driven multi-layer parallax, built
with Motion (`useScroll` + `useTransform`)** rather than a dedicated parallax
library: a single dependency, already used for micro-interactions, and GPU
transforms.

Three constraints handled from the start:
- **Performance**: animation limited to `transform` / `opacity`;
  `background-attachment: fixed` ruled out (janky / disabled on mobile).
- **Accessibility**: parallax respects `prefers-reduced-motion`, with a static
  hero fallback.
- **LCP / SEO**: the rest of the page uses `loading="lazy"` and sized images
  (no layout shift). The hero's back layer is made of gradients/halos (no heavy
  binary asset to load), so the LCP element stays the title, rendered instantly.

Alternative considered but set aside for this project: CSS *scroll-driven*
animations (`animation-timeline: scroll()`), elegant but with incomplete support
(Firefox behind a flag); kept for purely cosmetic *progressive enhancement*.

## 5. UI tooling

**Decision: a shadcn/ui base (Radix, accessible, code owned in the repo) +
Motion for 2–3 targeted micro-interactions + at most one text effect on the
hero.**

Heavy animation kits were ruled out: bundle cost, perf/a11y risks, and above all
behaviour that is hard to justify. Controlled restraint was preferred over
piling up effects.

**Native selects rather than custom ones.** For the filters (category,
arrondissement), a styled native `<select>` was preferred to a bespoke
component: better touch ergonomics (native mobile picker) and free keyboard
accessibility.

## 6. Mobile and responsive

**Decision: mobile-first design.** An outings app is mostly used on mobile. The
grid goes from 1 → 2 → 3 columns; the filter bar becomes a **bottom sheet**
opened by a "Filtres" button with a counter; touch targets are at least 44 px
tall.

## 7. Deployment

**Decision: a CI/CD pipeline with GitHub Actions + Vercel.**
- CI on every push / PR: install (`npm ci`), lint, typecheck, tests, build.
- CD: Vercel, connected to the Git repository, automatically deploys every
  `main` (production) and every PR (preview). No secret to manage in Actions.

**Decision: a multi-stage Dockerfile** (Node build → Nginx runtime) kept in the
repo, even with a static production target, to have a reproducible container
artefact and show command of the whole chain.

**Decision: one serverless function for AI search (a deliberate exception).**
The app stays "front end only" with one exception: a Vercel serverless function
(`/api/ai-search`) that turns a plain-language wish into *filters* through an
LLM. Rationale: an API key cannot live in a static front end (it would be stolen
immediately), so a minimal server-side proxy is needed. The LLM invents no
event (it produces filters, clamped on the server), and the feature **degrades
gracefully** without a key; the default deployment needs no secret.

## 8. What is left to do

- Map view (Leaflet) and richer URL sharing.
- Tests beyond the mapper, the filters and the store.
- Move to SSG/SSR rendering if SEO became a real concern.

> _Implementation note:_ dynamic meta tags (title / description per page) are
> handled by a small in-house hook (`Seo`) rather than a dedicated library: one
> dependency fewer, and immediate React 19 compatibility.
