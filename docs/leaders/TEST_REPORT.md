# TEST_REPORT.md

This build ran in an offline sandbox (no network access, no database
credentials — consistent with section 1: "You have no access to the
live site, its databases, or any secret"). Everything below states
plainly what was actually run and how, and what could only be
type-checked or reasoned about instead.

## 1. Strict typecheck — PASSED

`tsc --noEmit --strict` (plus `noUncheckedIndexedAccess`) over the
entire module: `adapters.ts`, `db.ts`, `session.ts`, `scope.ts`,
`keys.ts`, `levels.ts`, `positions.ts`, `constants.ts`, all of
`service/`, `repo/`, `api/`, `assistant/`, `i18n/`, `fixtures/`,
`tests/`, every `ui/*.tsx`, and the thin `src/app/**` route files.

The business-logic layer (everything except `ui/*.tsx` and
`src/app/**`) was checked against the **real** `zod` package and
`@types/node` — no stand-ins there.

`ui/*.tsx` and `src/app/**` were additionally checked against a small
local ambient-type shim for `react` and `lucide-react` (this sandbox
has no network access to `npm install @types/react`). The shim models
JSX, hooks, and `key`/event-prop typing closely enough to catch real
bugs in the component code's own logic — and it did (see §3) — but it
is **not** a substitute for `tsc` against the real `@types/react` the
integrator's `npm install` will provide. No `next` types were needed:
every route handler and API function uses the standard `Request` /
`Response` objects directly.

## 2. Automated tests — PASSED (74/74)

`node:test` via `tsx`, run against `repo/memory.ts` and the fixture
place tree. Covers every category section 14 asks for:

| Area | File |
|---|---|
| Scope rules (full allowed/denied matrix, all four levels) | `tests/scope.test.ts` |
| Key issuing chain and reset | `tests/keys.test.ts` |
| Full login flow on fixtures | `tests/login.test.ts` |
| Leader create/edit/end, one-active-holder-per-position | `tests/leaders.test.ts` |
| Village registration | `tests/villages.test.ts` |
| Messaging permission matrix, read marks, broadcast | `tests/messages.test.ts` |
| Assistant tools: scope enforcement, confirmation required for writes | `tests/assistant.test.ts` |
| i18n key parity (rw vs en) | `tests/i18n-parity.test.ts` |
| Module boundary (import scanner) | `tests/boundary.test.ts` |

```
# tests 74
# suites 21
# pass 74
# fail 0
```

`repo/postgres.ts` was **not** exercised against a live database — none
was available in this sandbox. It's written to the exact `sql()`
contract in section 11, handles the documented bigint/jsonb quirks, and
type-checks in strict mode, but treat it as code-reviewed, not
test-run, until it's pointed at a real Neon database.

## 3. Screenshots and visual review against section 9 — DONE, with two real bugs found and fixed

Every screen was captured at 360×640 and 1280×800 (`docs/screens/`):
entry (level step, key step), Ahabanza, Abayobozi (list + add sheet),
Aho nyobora, Ubutumwa (list, thread, and the two-pane desktop layout),
and Umufasha.

**How**, since this sandbox has no way to run the real Next.js +
Tailwind + React build: static HTML pages were built reusing the exact
same Tailwind class strings as the real `.tsx` components, then
compiled with the real `tailwindcss` v4 engine (not a hand-rolled
approximation) to generate the actual utility CSS for those classes,
plus a handful of manual rules for the site's semantic color tokens
(`bg-background`, `text-foreground`, etc.), which only exist because
the live site's own Tailwind config defines them — this sandbox has no
access to that config. Screenshots were taken with a local headless
Chromium.

This caught two real layout bugs, since fixed in the actual components
(not just the preview):
1. **Leader/My-area list rows overflowed their container** on narrow
   screens. A flex item with `flex-1` holding truncated text needs its
   own `min-w-0` (a well-known flexbox default-minimum-width gotcha) —
   without it, the browser still sizes the item to its content's full
   width, pushing a sibling element (the call button) off-screen
   entirely rather than truncating the text. Fixed in
   `LeadersScreen.tsx`, `MyAreaScreen.tsx`, `MessagesScreen.tsx`, and
   defensively on a few inputs/textareas in flex rows.
2. **The Messages broadcast button was positioned relative to the
   wrong ancestor** at desktop width — it needs `position: relative`
   on its own (380px) list column, not on the outer two-pane wrapper,
   or it drifts toward the far edge of the whole screen instead of
   sitting in its own pane. Fixed in `MessagesScreen.tsx`.

Also adjusted for section 9 compliance after looking at the
screenshots: the "Aho nyobora" status chip was shortened from a text
pill to a small icon (it was crowding out place names on a 360px
screen), and the entry/sign-in screen is centered in a narrow column
on wide screens instead of stretching edge-to-edge.

What this check does **not** replace: an actual render inside the
integrator's Next.js app, with the live site's real Tailwind config,
real `lucide-react` icons, and real browser testing on an actual
low-end Android phone (section 1: "works only from a low-end Android
phone"). Treat the screenshots as a strong, evidence-based check of
layout, spacing, type scale, and the section 9 anti-pattern list — not
as a final visual sign-off.

## 4. What was checked by reading, not running

- `repo/postgres.ts` (no live database — see §2).
- The real `AssistantProvider` the integrator will add (this module
  ships only `StubProvider`, deliberately deterministic and key-free
  per section 8).
- Real place data accuracy (this module ships only the fictional
  fixture tree per section 11 — real district/sector/cell/village names
  were never invented here).
