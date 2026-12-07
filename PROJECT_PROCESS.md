# Project process log

A record of each completed phase: what was done, how it was verified, and what is still open.
Functional requirements come from the SDD. Decisions beyond it are in [docs/decisions-log.md](docs/decisions-log.md).

## Status overview

| Area | Status |
|---|---|
| Project setup (client / server / ai-service) | Done |
| Increment 1 backend (models, auth, categories, seeds) | Done: 67 server tests passing |
| Frontend UI build | **Phase 1 (inspection) done.** Phase 2 waits for the Figma design |
| Increments 2–6 backend | Not started |
| Git | Initialised 2026-12-07, branch `main` (local only) |

---

## Frontend UI build

### Phase 1: Inspection (2026-12-07), complete

**Existing frontend**
- React 19.3.1, Vite 8.4.1, Tailwind CSS 4.3.5 (`@tailwindcss/vite`) installed. The production build succeeds (219 kB JS, 5 kB CSS).
- Only a setup-check screen (`App.jsx`) exists. There are no routes, layouts, components or pages; the planned folders under `client/src` are empty.
- Centralised translation files exist (`src/i18n/locales/en|ur|hi.json`, 3 keys each) with `languages.js` (direction per language) and a key-parity test (4 tests passing).
- `vite.config.js` proxies `/api` to the Express server on port 5000.

**Backend APIs available for the frontend now (Increment 1)**
- `/api/auth/register`, `verify-email`, `resend-verification`, `login`, `forgot`, `reset`
- `/api/users/me`
- `/api/categories` (public), `/api/admin/categories` (admin)
- Every other screen (search, profiles, jobs, offers, shops, reviews, notifications, messages, admin queues, AI) has **no backend yet**. Those screens will use clearly labelled preview data until their increment is built.

**Findings recorded for approval:** see the inspection report in the conversation of 2026-12-07 (dependencies to approve, SDD constraints on the UI, implementation plan).


### Phase 2 attempt: rolled back (2026-12-07)
A coded purple/3D design system and homepage were built, then rolled back at the team's request: the UI will be designed in Figma first and Phase 2 redone from the approved frames. The client is back to its pre-Phase-2 state. The rolled-back code is kept in Git history (first commit `2388dba`) for reference only.
