# IWACU RWANDA — Design size rules (binding)

Status: binding for everyone who changes this site (people and AI tools). Set 2026-12-03 by the owner after a research pass. If you change any size, text, button or icon, you MUST follow this page. Do not invent new sizes. If a rule has to change, change this page first, then the code, and update `src/lib/design-rules.test.ts`.

## Why these numbers (research, checked 2026-12-03)
- Google Material 3 type scale: body 16 / 14 / 12 px, labels (buttons, tabs) 14 / 12 / 11 px, titles 22 / 16 / 14 px, headlines 32 / 28 / 24 px, display 36 px and up (developer.android.com, Material 3 in Compose).
- web.dev typography: body at 1rem (the browser default), fluid sizes with `clamp()` whose minimum is not below the user's preferred size, line length 45–75 characters (66 ideal), unitless line height.
- Pointer target size: WCAG 2.2 AA minimum 24×24 CSS px; WCAG AAA and Apple 44; Material 48 (w3.org/WAI/WCAG22 Understanding 2.5.8, Shopify dev docs).
- Phones: most use 360–430 CSS px wide in portrait; 390 is the most common design width; 320 is the stress-test minimum (Sizzy, BrowserStack, Altamira, 2026).
- TV / 10-foot UI (Android TV, Fire TV, Smashing 2025): viewing distance about 3 m; keep important content inside a 5% safe margin; fewer words, bigger elements; minimum 12 sp with a larger default.

## Test widths (every visual change is looked at in these)
320, 360, 390, 412, 430 (phones) · 768 (tablet) · 1024 · 1440 · 1920 · 2560/3840 (large monitors, TVs, projectors).
The site is phone-first. The owner presents on large TVs and projectors: the whole site grows with the screen (see "Large screens").

## Type scale (CSS px at the default 16 px root; always written in rem/Tailwind, never fixed px for body text)
| Role | Phone (≤639) | Tablet | Desktop | Notes |
|---|---|---|---|---|
| Page title (h1, hero) | 22–28 | 28–32 | 32–40 | never above 28 on a phone |
| Section title (h2) | 18–22 | 20–24 | 22–26 | |
| Card / list title (h3) | 15–17 | 16–18 | 16–18 | |
| Body text | 15–16 | 16 | 16 | the default; 14 only for secondary lines |
| Secondary text | 13–14 | 14 | 14 | helper lines, meta |
| Caption / small | 12 | 12 | 12–13 | |
| Micro label (uppercase tag) | 11 | 11 | 11–12 | the floor; nothing below 11 |
Line height: body 1.5; headings 1.15–1.25. Paragraph width at most 66 characters (`max-w-prose` / `max-w-[66ch]`). No letter-spacing tricks that shrink words.
Tailwind mapping: `text-xs` 12 · `text-sm` 14 · `text-base` 16 · `text-lg` 18 · `text-xl` 20 · `text-2xl` 24. A bare `text-3xl` or larger (30 px+) is not allowed on phones: write `text-2xl sm:text-4xl` (a size above 28 only from `sm:` upward).

## Controls
- Primary action button (e.g. “Menya aho uri”): height 44, label 14, maximum width 260 on phones, one per screen.
- Secondary button / link-button: height 40, label 13–14. Text links inside lines are exempt.
- Hit area of any control: at least 40×40 (never below 24×24). The visible icon can be smaller than the hit area.
- Icon sizes: 16 inside text and buttons, 18 for header icons, 20–24 only for standalone illustrations.
- Gap between neighbouring controls: at least 4 px.
- Inputs: text 16 px on phones (smaller makes some phones zoom when you tap).

## Header (every page)
- Height 52 on phones, 56 from tablet up. Logo 32 high on phones, 36 from tablet up, on its light plate, unchanged.
- Header icons (notifications, map, voice agent, accessibility, language): bare icons, 18 px, 40×40 hit area, no border, no box, no round background. Colour white. A soft tint appears only on hover/press.
- Notification badge: 14 px minimum, number 9 px bold.
- Icons: notifications = bell; map = map; voice agent = microphone; accessibility = universal-access figure (lucide `Accessibility`), never an eye; language = globe + short code.
- No stripes, ribbons, pattern lines or borders in the header, and none on the home hero. (Owner's order, 2026-12-03: no decorative lines.)
- Menus (language, etc.): open and close with the same tap, close on an outside tap and on Escape; item height 40, text 13.

## Imigongo, stripes and badges (owner's orders, 2026-12-03 and 2026-12-04)
- The Imigongo (Kinyarwanda geometric lines) background is REQUIRED. It is the identity of the site. It stays on every card and panel (pale surfaces with green lines, green surfaces such as the header, assistant header and map sheets with faint white lines). Do not remove it, do not add other patterns.
- It never sits behind a control: buttons, links, inputs, selects, map controls and the yellow action buttons are plain and stand alone (see the exclusion list in `globals.css`; use class `iwacu-bare` to exclude more).
- No coloured stripes or ribbons (blue/yellow/green lines), no glow rings, no pulsing suns or blurred halos.
- No badges: no pills, chips or rounded boxes around words (status, "AI", eyebrow labels). Status and labels are plain text, coloured if needed. Buttons keep their shape.
- Map labels are plain text with a white halo, not boxes.
- Only functional motion stays (a recording indicator, a loading spinner).
- The brand logo is used exactly as supplied and stays unchanged. The header map icon is the outline of Rwanda drawn from the project's own boundary data (`src/components/icons/RwandaMapIcon.tsx`).

## Map and dense overlays
- On the map screen controls (zoom, route, locate, layers) stand alone: 34 px, white, soft shadow, 18 px icons. Map buttons may be as small as 32 px because they are spaced at least 8 px apart (WCAG 2.2 AA minimum is 24 px).
- Map sheets: title 20 px, buttons 34–36 px with 12 px labels, village chips 34 px.

## Global control rule
- `globals.css` gives every button, `[role=button]` and link a 40×40 minimum hit area. Do not raise it back to 44. The primary action button is the only 44. The map screen is the one dense exception (32–34 px, see above).
- Line height of running text is `leading-normal` (1.5); use `leading-tight`/`leading-snug` for headings.

## Layout and cards
- Page padding 16 on phones, 24 from tablet up. Card padding 16 on phones (`p-4`), 20 from tablet up. Corner radius at most 24.
- Hero block on phones: padding 20, sun mark 52, one title, one subtitle, one primary button.
- Nothing may need horizontal scrolling at 320 px.
- Shadows soft and small; no glow rings around controls.

## Large screens, TVs, projectors
- From 1536 px wide the whole site scales up smoothly (root font size grows from 16 px to at most 30 px, see `globals.css`). All sizes therefore must be written in rem (Tailwind classes), so everything grows together. Do not use fixed px for text or control sizes outside the header icon tokens.
- Important content stays within the central container (max 1024 px at the base size, which becomes 1900 px at 30 px root). That also leaves a safe margin on TVs.
- On TVs fewer words and bigger elements win: do not add text blocks.

## Accessibility
- The owner's text-size setting (100/125/150/200 %) must keep working: never lock font sizes with `!important` and never go below the floors above.
- Contrast: body text at least 4.5:1, large text at least 3:1.

## Process rules for anyone changing the site
1. Pick every size from this page. Do not add a new size.
2. Before you publish, look at the page at 360 px and at 1920 px.
3. Keep the existing layout and wording; no extra explanatory or marketing text.
4. `npm run test:design` must pass. It blocks bare 30 px+ headings, new text under 11 px, and missing tokens.

## Government-services showcase (home page, middle)

- Component `GovServicesShowcase` sits in the middle of the home page (shown while no result is open). It replaced the old "Ubutumwa bw'aho uri" notification card, which must not come back on the home page (the bell in the header opens /amenyesha).
- No pause or arrow controls (owner order). Slides alternate green and yellow, each opens from the centre as an Imigongo diamond, and change by themselves every 10 seconds (`ROTATE_MS`); touch or hover holds the slide. No empty space: padding stays tight (about 225px tall on a phone). Title 24px, text 14px, label 11px capitals. Imigongo lines on the slide surface only.
- Tapping a slide sends its ready question to Iwacu AI (window event `iwacu:ask-ai`), which scrolls into view and answers by itself.
- The running strip lists institutions from `src/lib/gov-institutions.ts`; each name opens that institution's real website in a new tab. To add one: append `{ name, url }` (open the URL first to confirm it is the real site). `logo` is a slot for an official logo file the owner supplies in `/public/brand/gov/`; never fetch or redraw logos.
- Truth rule: a service that is not built yet is labelled "Biraza vuba" / written in the future tense. The answers behind the slides live in `src/lib/assistant/services-knowledge.ts` (reviewed, source-bound; no premium amounts; says IWACU cannot take payments yet).

### Showcase interaction (owner order, 2026-12-05)
- The showcase sits below the locate, search and result sections (above Iwacu AI), so it never jumps to the top when auto-locating starts.
- A quick tap anywhere on a slide changes it at once. A finger held down (or the mouse over it) holds the slide and pauses the strip so it can be read; the 10 s clock restarts after release.
- "Kanda ubaze Iwacu AI" is the only button on a slide; it asks Iwacu AI the slide's ready question.
- Motion keeps running on phones that report reduce-motion (slow strip, fade instead of diamond).
- Works without PointerEvent (touch/mouse fallback); no `inset` shorthand in showcase CSS.
- Every institution in `src/lib/gov-institutions.ts` must have its real site opened and confirmed before it is added.

