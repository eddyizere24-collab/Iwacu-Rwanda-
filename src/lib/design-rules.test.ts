import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync, existsSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

// Guards docs/DESIGN_SIZE_RULES.md (binding size rules). Change the rules page first, then this test.

const ROOT = process.cwd();

function sourceFiles(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) sourceFiles(path, out);
    else if (path.endsWith(".tsx") && !path.endsWith(".test.tsx")) out.push(path);
  }
  return out;
}

const files = [...sourceFiles(join(ROOT, "src/app")), ...sourceFiles(join(ROOT, "src/components"))];

test("the rules page and the AI-tool pointers exist", () => {
  for (const file of ["docs/DESIGN_SIZE_RULES.md", "AGENTS.md", "CLAUDE.md"]) {
    assert.ok(existsSync(join(ROOT, file)), `${file} is missing`);
  }
  assert.ok(readFileSync(join(ROOT, "CLAUDE.md"), "utf8").includes("docs/DESIGN_SIZE_RULES.md"));
});

test("size tokens exist in globals.css", () => {
  const css = readFileSync(join(ROOT, "src/app/globals.css"), "utf8");
  for (const token of ["--iwacu-header-h", "--iwacu-header-icon", "--iwacu-header-hit", "--iwacu-primary-btn-h", "--iwacu-title-phone"]) {
    assert.ok(css.includes(token), `${token} missing`);
  }
});

test("no bare 30px+ headings: sizes above 28px start from the sm: breakpoint", () => {
  const bare = /(^|[\s"'`])text-(3xl|4xl|5xl|6xl|7xl|8xl|9xl)(?=[\s"'`])/;
  const offenders: string[] = [];
  for (const file of files) {
    readFileSync(file, "utf8").split("\n").forEach((line, index) => {
      if (bare.test(line) && !line.includes("rounded-full")) offenders.push(`${file}:${index + 1}`);
    });
  }
  assert.deepEqual(offenders, [], "use text-2xl sm:text-4xl instead of a bare text-3xl or larger");
});

test("no new text below 11px (only the header badge is 9px)", () => {
  let tiny = 0;
  for (const file of files) {
    tiny += (readFileSync(file, "utf8").match(/text-\[(8|9|10)px\]/g) ?? []).length;
  }
  assert.ok(tiny <= 1, `${tiny} uses of text under 11px; the floor is 11px (the header badge is the only exception)`);
});

test("header icons are bare: no box, border or stripe in the header", () => {
  const header = readFileSync(join(ROOT, "src/components/AppHeader.tsx"), "utf8");
  assert.ok(!header.includes("ribbon-rwanda"));
  const css = readFileSync(join(ROOT, "src/app/globals.css"), "utf8");
  assert.ok(/\.iwacu-header::before \{\s*content: "";[^}]*width: 50%;[^}]*mask-image/.test(css), "header: left half white-yellow blend that melts into the green");
  assert.ok(/\.iwacu-brand-link \{[^}]*background: transparent;[^}]*box-shadow: none;/.test(css), "logo has no box or background of its own");
  const start = css.lastIndexOf(".iwacu-header-control {", css.indexOf("width: var(--iwacu-header-hit);"));
  const block = css.slice(start, css.indexOf("}", start));
  assert.ok(block.includes("border: 0;") && block.includes("background: transparent;"));
});

test("header uses the accessibility figure and the microphone, not the eye or audio lines", () => {
  const access = readFileSync(join(ROOT, "src/components/AccessibilitySettings.tsx"), "utf8");
  const agent = readFileSync(join(ROOT, "src/components/IwacuRemoteAgent.tsx"), "utf8");
  assert.ok(access.includes("<Accessibility ") && !access.includes("<Eye "));
  assert.ok(agent.includes("<Mic className=\"relative") && !agent.includes("<AudioLines"));
});

test("Imigongo background stays on surfaces, never behind controls; no stripes", () => {
  for (const file of files) {
    assert.ok(!readFileSync(file, "utf8").includes('className="ribbon-rwanda'), `${file} has a ribbon stripe`);
  }
  const css = readFileSync(join(ROOT, "src/app/globals.css"), "utf8");
  assert.ok(css.includes("svg+xml"), "the Imigongo background is the site's identity and must stay");
  assert.ok(/\.ribbon-rwanda \{\s*display: none !important;/.test(css));
  assert.ok(css.includes(':where(:not(button, a, input, textarea, select, label, [role="button"]'), "controls must be excluded from the pattern");
  assert.ok(/\.iwacu-header::after \{\s*content: "";/.test(css), "header carries the pattern");
});

test("no pill badges: status labels are plain text", () => {
  const offenders: string[] = [];
  for (const file of files) {
    readFileSync(file, "utf8").split("\n").forEach((line, index) => {
      if (/<span[^>]*className=[^>]*rounded-full[^>]*(px-2|px-3)[^>]*(py-0\.5|py-1)/.test(line)) offenders.push(`${file}:${index + 1}`);
    });
  }
  assert.deepEqual(offenders, []);
});

test("the header map icon is the outline of Rwanda", () => {
  const header = readFileSync(join(ROOT, "src/components/AppHeader.tsx"), "utf8");
  assert.ok(header.includes("RwandaMapIcon"));
  assert.ok(existsSync(join(ROOT, "src/components/icons/RwandaMapIcon.tsx")));
});

test("every button and link gets a 40px hit area, not more", () => {
  const css = readFileSync(join(ROOT, "src/app/globals.css"), "utf8");
  assert.ok(/button,\s*\[role="button"\],\s*a \{\s*min-height: 40px;\s*min-width: 40px;/.test(css));
});

test("home page: government showcase replaces the notification card", () => {
  const page = readFileSync(join(process.cwd(), "src/app/page.tsx"), "utf8");
  const showcase = readFileSync(join(process.cwd(), "src/components/GovServicesShowcase.tsx"), "utf8");
  const notifications = readFileSync(join(process.cwd(), "src/components/LocationChangeNotifications.tsx"), "utf8");
  assert.ok(page.includes("<GovServicesShowcase />"));
  assert.ok(!notifications.includes("Ubutumwa bw'aho uri n'imbibi z'imidugudu\"</h2>") && !/<section/.test(notifications), "notification card must not render");
  assert.match(showcase, /Biraza vuba/);
  assert.doesNotMatch(showcase, /setStill|still\b/, "showcase must keep moving on reduce-motion phones");
  assert.doesNotMatch(showcase, /ChevronLeft|ChevronRight|Pause|Play/, "showcase has no pause or arrow controls (owner order)");
  assert.match(showcase, /iwacu:ask-ai/);
  assert.match(showcase, /TAP_MS/, "a quick tap changes the slide (owner order)");
  assert.match(showcase, /setHeld\(true\)/, "a held finger or hover holds the slide (owner order)");
  assert.match(showcase, /"PointerEvent" in window/, "legacy touch and mouse fallback for old browsers");
  assert.match(showcase, /ROTATE_MS = 10000/);
  assert.match(showcase, /GOV_INSTITUTIONS/);
});

test("showcase keeps moving under reduced motion and sits below the locate and result sections", () => {
  const css = readFileSync(join(process.cwd(), "src/app/globals.css"), "utf8");
  assert.match(css, /prefers-reduced-motion: reduce\) \{\s*\.iwacu-gs \.iwacu-gs-track \{\s*animation-duration: var\(--gs-run-slow, 180s\) !important/);
  const page = readFileSync(join(process.cwd(), "src/app/page.tsx"), "utf8");
  assert.ok(page.indexOf("<GovServicesShowcase />") > page.indexOf("{/* 2. SEARCHING STATE"), "showcase must come after the searching section");
  assert.ok(page.indexOf("<GovServicesShowcase />") > page.indexOf("status === \"success\" && data && ("), "showcase must come after the results");
});
