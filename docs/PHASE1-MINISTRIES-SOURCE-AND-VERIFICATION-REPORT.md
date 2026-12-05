# Phase 1: Rwanda Government and Ministries — Source and Verification Report

**Prepared:** 5 December 2026  
**Project:** IWACU RWANDA / Iwacu AI  
**Repository:** https://github.com/eddyizere24-collab/Iwacu-Rwanda-  
**Phase:** 1 — Government, Cabinet and ministries only

## Executive result

The Phase 1 knowledge pack is now present on the review branch. It contains a machine-readable reference, a curated Kinyarwanda / English / French answer module, routing into the existing knowledge system, and automated tests.

The pack is grounded in the Government of Rwanda's Cabinet page, checked on 5 December 2026. It represents **19 separately titled ministry sections** plus the separately listed **Minister in the Office of the Prime Minister**. Counting that OPM ministerial office gives 20 ministerial portfolio entries. This distinction is preserved because the supplied Reference Guide's extracted table counts 20 entries, while the official Cabinet page presents the OPM position separately.

## Corrected current office holder

The supplied extraction report lists Judith Uwizeye as Minister of Public Service and Labour. That entry is no longer current.

- The Government of Rwanda Cabinet page checked on 5 December 2026 lists **Julienne Uwacu** as Minister of Public Service and Labour.
- MIFOTRA's official handover notice identifies Judith Uwizeye as the outgoing minister and Julienne Uwacu as the incoming minister.
- The assistant now gives Julienne Uwacu as the current minister and preserves Judith Uwizeye only as the previous office holder.

This correction is reflected in the JSON, the answer module, its source metadata and tests.

## Constitutional and governance framework

The knowledge pack also includes the Constitution of the Republic of Rwanda, amended in 2023 and published in Official Gazette n° Special of 04/08/2023. It summarises Articles 112 and 115–122 on senior officials, Cabinet composition, appointment, Cabinet responsibilities and accountability, oath of office, the Prime Minister's powers, implementation of laws, and collective responsibility. The expanded Article 119 summary includes the 30-day deadline to present the Government programme to Parliament, determination of Cabinet members’ duties, convening and chairing Cabinet, and issuing orders within the Prime Minister’s competence. The source is the official Parliament-hosted Gazette text:

https://www.parliament.gov.rw/fileadmin/user_upload/Parliament/STATUTORY_DOCUMENTS/The_Constitution_of_the_Republic_of_Rwanda.pdf

Selected chronology entries cover the 10 June 2026 Cabinet reshuffle and the 27 October 2026 MIFOTRA appointment change. The June reshuffle entry is marked as based on the supplied PDF report and dated press coverage; the MIFOTRA change is tied to the official ministry handover notice and the current Cabinet roster.

## Coverage

The structured reference includes:
- The Prime Minister and the Minister in the Office of the Prime Minister.
- All 19 separately titled ministry sections on the official Cabinet page.
- The current minister for each ministry.
- The 12 Ministers of State displayed by the Cabinet page, grouped under their portfolios.
- A concise responsibility summary for each ministry in Kinyarwanda, English and French.
- RDB and RGB as other Cabinet-listed institutions, not as ministries.
- The distinction between the 19 ministry sections and 20 ministerial portfolio entries.
- A verification note for the MIFOTRA change and a warning that the separate gov.rw Ministries directory may contain stale office holders.
- Parliament, Senate, Chamber of Deputies and MPs explicitly reserved for Phase 2.

The role guide distinguishes the Prime Minister, Ministers, Ministers of State and Permanent Secretaries. It explains that a Permanent Secretary is a senior public official in a ministry listed under Constitution Article 112(4)(g), while Ministers and Ministers of State are members of Cabinet under Article 115. It also records the separate responsibility of the Minister in the Office of the Prime Minister and warns that unverified Permanent Secretary names are not asserted as current facts.

## Source hierarchy

1. **Government of Rwanda — Cabinet**  
   https://www.gov.rw/cabinet  
   Official current Cabinet roster, minister and Minister of State names, and ministry mandate summaries. Checked 5 December 2026.

2. **MIFOTRA — Ministry welcomes new Minister in official handover**  
   https://www.mifotra.gov.rw/news-detail/ministry-of-public-service-and-labour-welcomes-new-minister-in-official-handover  
   Official confirmation that Judith Uwizeye was outgoing and Julienne Uwacu incoming.

3. **The Ministries of the Government of Rwanda — Comprehensive Reference Guide**  
   Supplied PDF snapshot date: 4 December 2026. The previous extraction report identifies the roster table on page 5 and reports that 33 pages were processed.

## Extraction and page-reference limitation

The actual PDF binary was not mounted in this integration session. The report that all 33 pages were processed and the page-5 table reference come from the project owner's pasted Grok handoff, not from a fresh page-by-page inspection here. Accordingly:
- Page 5 is referenced only for the roster table described in that handoff.
- No other PDF page numbers have been guessed.
- Ministry mandate descriptions in the new JSON and answers cite the official Cabinet page, where the descriptions are directly available.
- The JSON records this provenance limitation explicitly.

## Data-quality decisions

- RDB and RGB are shown as separate institutions on the Cabinet page, not as ministry sections. The supplied Reference Guide describes their CEO roles as having ministerial rank; the knowledge answer preserves that as a claim from the supplied guide and explicitly says it has not been separately verified against a legal instrument.

- Current MIFOTRA minister: Julienne Uwacu; Judith Uwizeye is historical.
- Official Cabinet page shows 19 titled ministries plus a separately listed OPM ministerial office. The pack does not label that OPM role as a twentieth separately titled ministry.
- Use Cabinet and ministry appointment/handover notices for current incumbents, rather than assuming the separate Ministries directory is always current.
- RDB and RGB are listed as other institutions, not inserted into the ministry count.
- Unverified appointment dates and unconfirmed Permanent Secretary details are not invented.

## Files in this Phase 1 pack

- `src/data/governance/ministries-reference-2026-12-04.json`
- `src/lib/assistant/ministries-knowledge.ts`
- `src/lib/assistant/ministries-knowledge.test.ts`
- `docs/PHASE1-MINISTRIES-SOURCE-AND-VERIFICATION-REPORT.md`
- `docs/PHASE1-MINISTRIES-INTEGRATION-GUIDE.md`

The pack is on a review branch only. It has not been merged to `main` and has not been deployed to production.
