# Iwacu Rwanda — Leaders Workspace ("Part 1: The House")

This is one detachable module: the Leaders Workspace at `/abayobozi`.
It plugs into the main Iwacu Rwanda Next.js site.

## What's in this ZIP

```
src/leaders/            the whole module — see section 12 of the brief
src/app/abayobozi/**        thin page route (renders the module's UI)
src/app/api/abayobozi/**    thin API routes (call into src/leaders/api)
migration.sql            run this once against your database
README.md DECISIONS.md TEST_REPORT.md
docs/screens/*.png       screenshots at 360x640 and 1280x800
```

## 1. Copy the files in

Drop `src/leaders/`, `src/app/abayobozi/`, and `src/app/api/abayobozi/`
straight into the main site's `src/` folder. Nothing else needs to move.

The route files use the import alias `@/leaders/...`, which assumes
the standard Next.js `"@/*": ["./*"]` (or `["./src/*"]`) alias already
in the site's `tsconfig.json` — the default from `create-next-app`. If
your project uses a different alias, update the `@/leaders/...` imports
in `src/app/api/abayobozi/**` and `src/app/abayobozi/page.tsx`
accordingly; nothing inside `src/leaders` itself uses this alias.

## 2. Install dependencies

The module itself needs only:
```
npm install zod lucide-react
```
`react`, `react-dom`, and `next` are assumed already present (peer
dependencies — see `package.json`).

## 3. Set the two environment variables

```
LEADERS_DATABASE_URL=postgres://...          # a Neon Postgres 17 connection string
LEADERS_SESSION_SECRET=<a long random string>
```
Without `LEADERS_SESSION_SECRET` set, the module falls back to a
development-only value (clearly marked in `src/leaders/adapters.ts`) —
**do not ship to production without setting a real one.**

## 4. Run the migration

```
psql "$LEADERS_DATABASE_URL" -f migration.sql
```
This creates `entry_keys`, `leaders`, `villages`, `conversations`,
`messages`, `assistant_turns`, `assistant_proposals`, and
`leader_events`, and seeds the national key as `000000`.

## 5. Connect the real data (the only two functions to replace)

Everything the module needs from "the rest of the site" goes through
`src/leaders/adapters.ts`:

- **`getPlaceProvider()`** — currently returns the fictional fixture
  tree (`fixtures/places.ts`). Replace its body with a `PlaceProvider`
  backed by the real administrative place data (country → district →
  sector → cell → village), implementing the same four methods
  (`getPlace`, `listChildren`, `getAncestors`, `search`). The
  signatures in `adapters.ts` must not change.
- **`getAssistantProvider()`** — currently returns `StubProvider`
  (`assistant/stub.ts`), a deterministic pattern-matcher that needs no
  key. Replace its body with a provider backed by the real language
  model, implementing `AssistantProvider.respond({messages, tools,
  context}) → {text?, toolCalls?}` (see `assistant/provider.ts`). The
  tool layer (`assistant/tools.ts`) already enforces scope and
  confirmation — the new provider only needs to decide which tool to
  call and compose natural-language replies; it never touches data
  directly.

Nothing else in `src/leaders` needs to change to go live.

## 6. First login

The national (Igihugu) key is seeded as `000000`. Sign in at
`/abayobozi` choosing "Igihugu," key `000000`, then use "Aho nyobora" →
tap the key icon on a district to issue its first real key, and so on
down the chain (section 4).

## Running tests and the typecheck

This ZIP ships only the module's own files (section 16's list), not a
`package.json` or `tsconfig.json` — those belong to the main site and
already exist there. Once the dependencies above are installed and
`tsconfig.json`'s `compilerOptions.strict` is `true`, from the site's
root:
```
npx tsc --noEmit                              # strict typecheck
npx tsx --test src/leaders/tests/*.test.ts    # the automated tests
```
See TEST_REPORT.md for exactly what was run and what wasn't (this
sandbox had no network access and no live database — see DECISIONS.md).

## Swapping the data store

`repo/memory.ts` (used by every test) and `repo/postgres.ts` (the real
backend) both implement the same six repository interfaces in
`repo/types.ts`. To use a different store, write a third implementation
of those interfaces and swap it in `createPostgresRepos()`'s call site
in `src/app/api/abayobozi/_deps.ts` — nothing in `src/leaders` needs to
change.

## Integration with the Iwacu site (host touch-points)

Everything lives in `src/leaders`, `src/app/abayobozi`, `src/app/api/abayobozi`, `docs/leaders`. To detach, delete those and remove the single line `./src/leaders/**/*.{ts,tsx}` from `tailwind.config.ts`.

- Env vars (Vercel): `LEADERS_DATABASE_URL` (own Neon database), `LEADERS_SESSION_SECRET`.
- Places come from the bundled NISR index (`src/leaders/places/nisr-index.json`), no network.
- Relative imports inside `src/leaders` must have no `.js` suffix (Next/webpack does not resolve it).
- Bottom tab bar and floating buttons are offset (8.5rem / 13rem) so they clear the site's fixed bottom strips and the help button.
- Known by-design gap: the national entry key is `000000` with no attempt limit ("security later").
