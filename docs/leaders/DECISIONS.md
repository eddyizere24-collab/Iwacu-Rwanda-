# DECISIONS.md

Every point below was ambiguous or unspecified in the brief. Section 3's
principles were used to pick the simplest sensible option in each case.

## Place codes and the national office

- `entry_keys.place_scope_code` for the national (igihugu) row is `''`
  (matches the column default and keeps `UNIQUE(level, place_scope_code)`
  meaningful for the one national row). This is purely a key-lookup
  convention.
- The national **session**, once signed in, always carries
  `placeCode = "RW"` (the real country place code from the fixture
  tree / the integrator's PlaceProvider), never `''` — every permission
  check in `scope.ts` depends on real place-tree codes, and `"RW"` is
  the only code every other place is a descendant of. `constants.ts`
  exports `COUNTRY_PLACE_CODE = "RW"` as the single source of truth for
  this, since the product serves exactly one country.

## Positions

- Position codes and labels live in `positions.ts`, one file, as asked.
  Akarere has three: `mayor`, `deputy_mayor_economic`,
  `deputy_mayor_social`. The brief said only "plus the deputy mayors"
  without naming them — these two titles (and their Kinyarwanda/English
  text in `i18n/rw.ts` / `i18n/en.ts`) are placeholders. The owner will
  correct the wording; only `positions.ts` and the two dictionary files
  need to change.

## Registering a village (section 5 vs section 6)

- Section 5's table lists "registers villages" under Akagari's row, but
  section 5's opening sentence states the general rule: an office may
  act on its own place and anything below it. `registerVillage` follows
  the **general rule** (any office with the cell in scope — the cell
  itself, its sector, its district, or the national office — can
  register a village there), not an akagari-only restriction. This
  matches "A logged-in office at place P may read and write anything
  whose place is P or a descendant of P" literally.

## Messaging and broadcast

- A broadcast message is a **property of the message**
  (`messages.is_broadcast`), not a separate conversation type. Section
  7 says recipients "see it as a normal conversation with a
  sender-only label" — so broadcast messages land in the same
  conversation as any other message between those two offices, just
  flagged and shown with the "Ubutumwa rusange" / "Broadcast" label.
- `conversations` gained a `last_message_body` column beyond the bare
  schema in section 11, because section 7's own UI spec asks for a
  conversation list showing "last message, time, unread dot" — the
  text needs to live somewhere, and re-fetching the last message from
  `messages` for every row in the list would be far more expensive
  than keeping one denormalized column in sync on send.

## A few small API additions beyond section 13's "suggested" list

Section 13 calls its endpoint list "suggested," and section 11 says
"you add what the brief needs." Three small additions:
- `GET /home` — combines "places without a leader" + unread count for
  the Ahabanza tab in one call, instead of making the client stitch
  two responses together.
- `GET /area?parent=` — the "Aho nyobora" drill-down (children of a
  place, each with a leader-recorded status chip). This needed its own
  endpoint because computing "does this child have a leader" efficiently
  requires the same scoped query `listPlacesWithoutActiveLeader` already
  uses internally; exposing that one call keeps the client simple.
- `GET /places/by-code?codes=a,b,c` — resolves place codes to display
  names in batch, used to show a leader's or a conversation partner's
  place name in list rows without an N+1 fetch per row.

## Visual spec at desktop width (section 9)

- All screens: content is centered with `max-width: 1100px` inside the
  top bar, bottom tabs, and main content area, as asked.
- **Messages** gets the literal two-pane treatment section 9 describes:
  a 360–420px list column and a detail (thread) pane, both visible at
  once at `≥1024px`.
- **Leaders** and **My Area** use the existing bottom-sheet component,
  which already becomes a centered modal dialog (not pinned to the
  screen edge) at `≥640px` widths, rather than a full master-detail
  two-pane split. Building genuine inline (non-overlay) detail panes for
  those two screens is a reasonable follow-up if the owner wants the
  literal two-pane layout there too — it wasn't done here to keep Part
  1 within scope.
- The entry (sign-in) screen is a single short form, not a list; at
  wider screens it's centered in a narrow (480px) column rather than
  stretched edge-to-edge, which matches "compact" better than a
  full-width login form would.
- "Aho nyobora"'s status chip (has a leader / doesn't) is a small
  colored dot/check, not a text pill — a text pill ("Hari umuyobozi" /
  "Nta muyobozi") crowded out the place name on a 360px-wide screen for
  longer place names. The brief itself calls it a "small status chip."

## Keys and secrets

- `LEADERS_SESSION_SECRET` has a clearly-marked development-only
  fallback value in `adapters.ts` so the module runs without any
  secrets configured; the integrator must set a real one in
  production (the code comments say so at the point it matters).
- Keys stay plain text in `entry_keys.key_value`, exactly as section 4
  asks, isolated behind `keys.ts`.

## What wasn't executed in this sandbox

`repo/postgres.ts` is written to the exact `sql()` contract in section
11 and type-checks in strict mode, but could not be run against a real
Neon database — this build environment has no network access and no
database credentials, consistent with section 1 ("You have no access
to the live site, its databases, or any secret"). `repo/memory.ts`
carries every automated test in `tests/`. See TEST_REPORT.md for the
full account of what was and wasn't run.
