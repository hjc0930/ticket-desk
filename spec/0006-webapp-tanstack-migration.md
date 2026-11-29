# 0006: Webapp TanStack Router and Form Migration

## Status

Completed.

## Background

The web application routed with `react-router` 8 (declarative `<Routes>`, component-level guard wrappers) and held every form field in per-field `useState` with a single form-level error string. On 2026-11-15 the decision was made to migrate the webapp to `@tanstack/react-router` and `@tanstack/react-form`, reusing the TanStack stack already present for server state (`@tanstack/react-query`). The backend API contract is untouched; the migration is a client-side library swap.

## Goals

- Replace `react-router` with `@tanstack/react-router` using code-based routing; the route table stays in `webapp/src/App.tsx` and no view files move.
- Replace the seven hand-rolled forms (login, ticket creation, category create/edit, user create/edit, admin password reset, ticket comment, ticket assignment) with `@tanstack/react-form`.
- Preserve page behavior, URLs, guard semantics, filter serialization, and mutation wiring. Server errors keep rendering as the existing form-level banner because the API envelope carries no per-field paths.
- Keep all data fetching in components through TanStack Query; route loaders are out of scope.

## Non-goals

- No backend, API, or `spec/module-webapp/ticket-workspace.md` page-requirement changes.
- No file-based routing, no Vite router plugin, no new runtime dependencies (search params validate with plain functions, not Zod).
- No route loaders or prefetching changes; no auth/session persistence changes.

## Decisions

| Concern        | Decision                                                                                                                                                                                                                                                                                                                                                                                                           |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Routing style  | Code-based routing (`createRootRouteWithContext`, `createRoute`, `createRouter`) declared in `src/App.tsx`. Typed `Link`/`navigate` refer to URL paths (`/tickets`, `/tickets/$id`).                                                                                                                                                                                                                               |
| Guards         | A shared `requireSession` runs in route `beforeLoad` and redirects to `/login`; `/users` adds the admin role check. Guards read the session from router context supplied by `RouterProvider context`; `AuthProvider.onSessionChange` calls `router.invalidate()` so guards re-run after login/logout without a `useAuth`↔router import cycle.                                                                      |
| App shell      | `AppShell` takes `children`. The `/tickets` route is the layout route rendering `AppShell` + `Outlet`; `/categories` and `/users` wrap their page in `AppShell` directly. A pathless layout route was rejected because its id leaks into typed paths (`/protected/tickets`).                                                                                                                                       |
| Login redirect | The intended URL rides as a `/login?from=<path>` search param (validated by the login route's `validateSearch`) instead of history state, so it survives a reload; login success navigates by `href`.                                                                                                                                                                                                              |
| Search params  | Each list route declares `validateSearch` returning all-optional fields (defaults omitted, so URLs stay minimal); views read via `useSearch({ from })` and write with `useNavigate` functional `search` updaters that reset `page` on filter change. Search schemas with all-optional properties also keep `Link`/`navigate` `search`-optional at the type level.                                                  |
| Forms          | `useForm` + `form.Field` render props colocated in the existing views and form components. Field validators keep the previous rules and messages and now surface per field through `FieldError`/`firstFieldError` (the API envelope has no field paths, so server errors stay form-level). Mutations keep `useMutation`; submit buttons stay disabled via `mutation.isPending`; success paths call `form.reset()`. |
| Filter panels  | List filter controls are URL state, not submit forms; they are not migrated to `@tanstack/react-form`. Status-transition buttons stay plain buttons.                                                                                                                                                                                                                                                               |

## Verification

- `pnpm --filter ticket-desk-webapp run build` (tsc + vite) passes; `react-router` is removed from `webapp/package.json`.
- `App.spec.tsx` re-works on `createAppRouter` with `createMemoryHistory` and still asserts the `/tickets` vs `/tickets/new` hierarchy, breadcrumb, return action, and selected navigation (`nav-link active` plus `aria-current="page"`; TanStack Link appends an `active` class by default, which has no styling outside `.nav-link`).
- Root quality gates (`format:check`, `lint`, `typecheck`, `test`, `test:e2e`) stay green; backend is untouched.
- Manual smoke through the dev proxy: unauthenticated redirect and post-login return URL, ticket filters/pagination URL round-trip, ticket creation with per-field validation, comment/assignment/transition actions, category and user management including password reset.

## Implementation record

Completed on 2026-11-15:

- `src/App.tsx` owns the route tree, search validators, guards, and `createAppRouter` (context + optional history) with the router singleton registered for typed navigation.
- `src/main.tsx` wires `AuthProvider` → `RoutedApp` (`RouterProvider` with session context) and invalidates the router on session changes.
- All twelve former `react-router` importers moved to `@tanstack/react-router`; `TicketDetailView` reads `$id` via `useParams({ from: '/tickets/$id' })` instead of parsing `location.pathname`.
- Forms migrated in place: `LoginView`, `NewTicketView` (char counter reads field value), `CategoryForm`/`UserForm` (same `initial`/`pending`/`onSave`/`onCancel` props, so views are unchanged apart from the reset-password inline form), `UsersView` reset, `TicketDetailView` comment and assignment forms.
- Two accepted UI deltas: client validation errors render per field instead of one banner, and the login return URL is visible in `/login?from=…`.
