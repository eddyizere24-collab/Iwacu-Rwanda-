# Phase 1 Ministries Knowledge — Integration Guide

## Current integration

The ministries knowledge pack is connected to the existing Iwacu AI curated-knowledge path.

| Path | Change |
|---|---|
| `src/data/governance/ministries-reference-2026-12-04.json` | New structured official Cabinet and PDF-snapshot reference |
| `src/lib/assistant/ministries-knowledge.ts` | New deterministic rw/en/fr replies and subtopic resolution |
| `src/lib/assistant/ministries-knowledge.test.ts` | New routing, correction, count, language and source tests |
| `src/lib/assistant/knowledge.ts` | Imports the module, recognises the new topic and dispatches curated replies |
| `src/lib/assistant/contracts.ts` | Allows `rwanda_ministries` in conversation knowledge context |
| `package.json` | Adds ministries tests to `npm run test:assistant` |

No separate model call is needed for these curated facts. The existing assistant intent classifier resolves the question through `resolveKnowledgeTopic`; the existing engine then returns the curated answer, sources, confidence label and suggestions.

## Supported question groups

- Constitutional distinctions between Ministers, Ministers of State and Permanent Secretaries (Articles 112 and 115–121).
- Dedicated answer for the count of Ministers of State (12), separate from ministry counts.
- Constitutional composition of Cabinet and appointment rules (Articles 115–116).
- Government accountability, oath of office, Prime Minister powers, implementation of laws and collective responsibility (Articles 117–122).
- Selected dated changes to ministry portfolios and leadership.

- Number and structure of ministry portfolios.
- Full ministry list and current ministers.
- Prime Minister.
- Minister in the Office of the Prime Minister.
- Minister of State list and portfolio-specific State Ministers.
- Responsibilities, current Minister and State Ministers for each ministry.
- RDB and RGB as other Cabinet-listed institutions.

The ministry data uses current Cabinet page content checked on 5 December 2026. For MIFOTRA it also uses the official handover notice to resolve the outdated Judith Uwizeye entry in the supplied PDF extraction.

## Language handling

Questions are routed and answered in Kinyarwanda, English or French. The ministry names, current minister names and short mandate descriptions have language-specific values in the JSON reference. Names remain in their official form.

## Verification commands

Run in the repository environment:

```bash
npm run typecheck
npm run test:assistant
```

The assistant test script now includes `ministries-knowledge.test.ts`.

## Exclusions and safety

- No changes to the API route, Supabase, database schema, GPS/location, leaders registry, authentication, environment variables or deployment settings.
- No Parliament, Senate, Chamber of Deputies or MP directory has been added. Those topics remain Phase 2.
- Do not deploy or merge this branch until CI and an owner review pass.
- The supplied PDF binary was not mounted in the integration session. The page-5 roster reference and 33-page processing statement are carried forward from the Grok report; page numbers not independently exposed in that report are not fabricated.
