"use client";

import { useEffect, useRef, useState, type KeyboardEvent, type MouseEvent, type PointerEvent, type TouchEvent } from "react";
import { ArrowRight, FileCheck2, HeartPulse, Landmark, LayoutGrid, Network, Scale, type LucideIcon } from "lucide-react";
import { useI18n } from "@/components/LocaleProvider";
import { GOV_INSTITUTIONS } from "@/lib/gov-institutions";

/**
 * Government-services showcase for the middle of the home page.
 * - Motion is deliberate and slow, so it keeps running even when the phone reports "reduce motion"
 *   (low-end Androids report it in battery saver, which silently froze the slides and the strip).
 *   Under that setting the diamond opening becomes a soft fade. Touch or hover always holds it.
 * - Six slides that alternate green and yellow; each new slide opens from the centre as an
 *   Imigongo diamond. They move by themselves every 10 seconds.
 * - Owner order: a quick TAP anywhere on a slide changes it at once. Keeping a FINGER DOWN (or the mouse over it)
 *   holds the slide so it can be read carefully; it moves on only after the finger is lifted and a full 10 s pass.
 * - The line "Kanda ubaze Iwacu AI" is the one real button on a slide: it asks Iwacu AI the slide's ready
 *   question (event "iwacu:ask-ai"); the answer appears by itself.
 * - Works without PointerEvent too (old Android WebViews, iOS 12): touch and mouse events are the fallback.
 * - A continuous strip of national institution names runs along the bottom. Each name is a link to
 *   that institution's real website (list and logo slots: src/lib/gov-institutions.ts).
 * - Services that are not built yet say "Biraza vuba" and use the future tense. Never claim more.
 */
type Slide = {
  id: string;
  tone: "green" | "yellow";
  Icon: LucideIcon;
  label: string;
  title: string;
  body: string;
  /** Ready question sent to Iwacu AI when the slide is tapped. */
  ask: string;
};

const SLIDES: Slide[] = [
  {
    id: "minaloc",
    tone: "green",
    Icon: Landmark,
    label: "MINALOC",
    title: "Abayobozi bawe, hafi yawe.",
    body: "Menya aho uri, ubone abayobozi kuva ku Mudugudu kugeza ku Karere. Ubu birakora.",
    ask: "Ninde uyobora aho ndi?",
  },
  {
    id: "mituweli",
    tone: "yellow",
    Icon: HeartPulse,
    label: "Mituweli",
    title: "Mituweli mu ntoki zawe.",
    body: "Menya aho wishyurira mituweli n'uko bikorwa, Iwacu AI iragusobanurira ako kanya. Kwishyurira muri IWACU biraza vuba.",
    ask: "Nishyura nte mituweli?",
  },
  {
    id: "irembo",
    tone: "green",
    Icon: FileCheck2,
    label: "Irembo",
    title: "Serivisi za leta, intambwe ku yindi.",
    body: "Menya Irembo icyo ari cyo n'uko uyikoresha, Iwacu AI iragusobanurira ako kanya. Kuyikoresha muri IWACU biraza vuba.",
    ask: "Irembo ni iki kandi nyikoresha nte?",
  },
  {
    id: "amategeko",
    tone: "yellow",
    Icon: Scale,
    label: "Amategeko · Biraza vuba",
    title: "Amategeko asobanutse.",
    body: "Iwacu AI izagusobanurira amategeko n'uburenganzira bwawe mu Kinyarwanda cyoroshye.",
    ask: "Wamfasha gusobanukirwa amategeko?",
  },
  {
    id: "inzego",
    tone: "green",
    Icon: Network,
    label: "Inzego z'ubuyobozi",
    title: "Kuva ku Mudugudu ukagera ku Gihugu.",
    body: "Menya uko inzego zikurikirana n'uko zingana, kuva ku Ntara kugeza ku Mudugudu.",
    ask: "U Rwanda rufite imidugudu ingahe?",
  },
  {
    id: "zose",
    tone: "yellow",
    Icon: LayoutGrid,
    label: "Serivisi zose, hamwe",
    title: "Leta mu kiganza cyawe.",
    body: "Serivisi z'abaturage zizongerwamo uko tugenda twubaka, ngo buri wese azibone ahantu hamwe.",
    ask: "Wamfasha iki?",
  },
];

const ROTATE_MS = 10000;
const REVEAL_MS = 1000;
/** A press shorter than this and shorter than TAP_SLOP pixels is a tap; anything longer is a hold to read. */
const TAP_MS = 350;
const TAP_SLOP = 12;
/** Seconds the institution strip needs per name, so the speed stays calm however many are added. */
const STRIP_SECONDS_PER_NAME = 3.8;
const STRIP_SECONDS_PER_NAME_SLOW = 6.4;

export function GovServicesShowcase() {
  const { t } = useI18n();
  const [index, setIndex] = useState(0);
  const indexRef = useRef(0);
  indexRef.current = index;
  const [previous, setPrevious] = useState<number | null>(null);
  const [held, setHeld] = useState(false);
  const rootRef = useRef<HTMLElement | null>(null);
  const [visible, setVisible] = useState(true);
  const pressRef = useRef<{ at: number; x: number; y: number; tap: boolean } | null>(null);
  const lastTouchRef = useRef(0);

  useEffect(() => {
    const node = rootRef.current;
    if (!node || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { threshold: 0.2 });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  // The 10 s clock restarts after every change (tap or automatic) and after every hold, so a slide always
  // gets its full time on screen once the reader lets go.
  useEffect(() => {
    if (held || !visible) return;
    const timer = window.setInterval(() => {
      if (document.visibilityState !== "visible") return;
      goTo(indexRef.current + 1);
    }, ROTATE_MS);
    return () => window.clearInterval(timer);
  }, [held, visible, index]);

  useEffect(() => {
    if (previous === null) return;
    const timer = window.setTimeout(() => setPrevious(null), REVEAL_MS + 80);
    return () => window.clearTimeout(timer);
  }, [previous, index]);

  function goTo(target: number) {
    const current = indexRef.current;
    const next = (target + SLIDES.length) % SLIDES.length;
    if (next === current) return;
    setPrevious(current);
    setIndex(next);
  }

  function askAi(question: string) {
    window.dispatchEvent(new CustomEvent("iwacu:ask-ai", { detail: { question } }));
  }

  const inStage = (target: EventTarget | null) => !!(target as Element | null)?.closest?.(".iwacu-gs-stage");
  const onButton = (target: EventTarget | null) => !!(target as Element | null)?.closest?.("[data-gs-ask]");

  function press(target: EventTarget | null, x: number, y: number) {
    setHeld(true);
    pressRef.current = { at: Date.now(), x, y, tap: inStage(target) && !onButton(target) };
  }
  function release(x: number, y: number, mouseOver: boolean) {
    const start = pressRef.current;
    pressRef.current = null;
    setHeld(mouseOver);
    if (!start || !start.tap) return;
    const quick = Date.now() - start.at < TAP_MS;
    const steady = Math.abs(x - start.x) < TAP_SLOP && Math.abs(y - start.y) < TAP_SLOP;
    if (quick && steady) goTo(indexRef.current + 1);
  }
  function cancel(mouseOver: boolean) {
    pressRef.current = null;
    setHeld(mouseOver);
  }

  const hasPointer = typeof window !== "undefined" && "PointerEvent" in window;
  const pointerHandlers = {
    onPointerDown: (e: PointerEvent) => press(e.target, e.clientX, e.clientY),
    onPointerUp: (e: PointerEvent) => release(e.clientX, e.clientY, e.pointerType === "mouse"),
    onPointerCancel: (e: PointerEvent) => cancel(e.pointerType === "mouse"),
    onPointerEnter: (e: PointerEvent) => e.pointerType === "mouse" && setHeld(true),
    onPointerLeave: (e: PointerEvent) => e.pointerType === "mouse" && (pressRef.current = null, setHeld(false)),
  };
  const legacyHandlers = {
    onTouchStart: (e: TouchEvent) => {
      lastTouchRef.current = Date.now();
      const touch = e.touches[0];
      press(e.target, touch?.clientX ?? 0, touch?.clientY ?? 0);
    },
    onTouchEnd: (e: TouchEvent) => {
      lastTouchRef.current = Date.now();
      const touch = e.changedTouches[0];
      release(touch?.clientX ?? 0, touch?.clientY ?? 0, false);
    },
    onTouchCancel: () => cancel(false),
    onMouseDown: (e: MouseEvent) => Date.now() - lastTouchRef.current > 800 && press(e.target, e.clientX, e.clientY),
    onMouseUp: (e: MouseEvent) => Date.now() - lastTouchRef.current > 800 && release(e.clientX, e.clientY, true),
    onMouseEnter: () => Date.now() - lastTouchRef.current > 800 && setHeld(true),
    onMouseLeave: () => Date.now() - lastTouchRef.current > 800 && (pressRef.current = null, setHeld(false)),
  };

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.target !== event.currentTarget) return;
    if (event.key === "ArrowRight" || event.key === " " || event.key === "Enter") {
      event.preventDefault();
      goTo(index + 1);
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      goTo(index - 1);
    }
  }

  const strip = [...GOV_INSTITUTIONS, ...GOV_INSTITUTIONS];
  const runStyle = {
    "--gs-run": `${Math.round(GOV_INSTITUTIONS.length * STRIP_SECONDS_PER_NAME)}s`,
    "--gs-run-slow": `${Math.round(GOV_INSTITUTIONS.length * STRIP_SECONDS_PER_NAME_SLOW)}s`,
  } as React.CSSProperties;

  return (
    <section
      ref={rootRef}
      aria-label={t("Serivisi za leta")}
      data-tone={SLIDES[index].tone}
      data-held={held}
      className="iwacu-gs mx-auto my-3 w-full max-w-3xl overflow-hidden rounded-2xl shadow-sm"
      onContextMenu={(event) => inStage(event.target) && event.preventDefault()}
      {...(hasPointer ? pointerHandlers : legacyHandlers)}
    >
      <div
        className="iwacu-gs-stage"
        aria-live="off"
        role="group"
        aria-roledescription="carousel"
        aria-label={t("Serivisi za leta")}
        tabIndex={0}
        onKeyDown={onKeyDown}
      >
        {SLIDES.map((slide, i) => {
          const state = i === index ? "active" : i === previous ? "previous" : "idle";
          const Icon = slide.Icon;
          return (
            <div
              key={slide.id}
              data-state={state}
              aria-hidden={state !== "active"}
              className={`iwacu-gs-slide ${slide.tone === "green" ? "iwacu-gs-green" : "iwacu-gs-yellow"}`}
            >
              <div className="iwacu-gs-copy">
                <p className="iwacu-gs-label">{t(slide.label)}</p>
                <h2 className="font-display mt-1.5 text-2xl font-semibold leading-[1.12] tracking-[-0.02em]">{t(slide.title)}</h2>
                <p className="mt-1.5 text-sm leading-normal">{t(slide.body)}</p>
                {state === "active" ? (
                  <button type="button" data-gs-ask className="iwacu-bare iwacu-gs-cta" onClick={() => askAi(slide.ask)}>
                    {t("Kanda ubaze Iwacu AI")}
                    <ArrowRight className="h-4 w-4" aria-hidden />
                  </button>
                ) : (
                  <span className="iwacu-gs-cta" aria-hidden>
                    {t("Kanda ubaze Iwacu AI")}
                    <ArrowRight className="h-4 w-4" aria-hidden />
                  </span>
                )}
              </div>
              <div className="iwacu-gs-emblem" aria-hidden>
                <span className="iwacu-gs-ring" />
                <span className="iwacu-gs-diamond" />
                <Icon className="iwacu-gs-icon" strokeWidth={1.6} />
              </div>
            </div>
          );
        })}
        <div className="iwacu-gs-dots" aria-hidden>
          {SLIDES.map((slide, i) => (
            <span key={slide.id} data-on={i === index} />
          ))}
        </div>
      </div>
      <div className="iwacu-gs-foot" aria-label={t("Inzego z'igihugu")}>
        <div className="iwacu-gs-window">
          <div className="iwacu-gs-track" style={runStyle}>
            {strip.map((item, i) => {
              const copy = i >= GOV_INSTITUTIONS.length;
              return (
                <span key={`${item.name}-${i}`} className="iwacu-gs-item">
                  <a
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    tabIndex={copy ? -1 : 0}
                    aria-hidden={copy}
                    aria-label={copy ? undefined : `${item.name}: ${t("urubuga rwa nyarwo")}`}
                    className="iwacu-bare iwacu-gs-link"
                  >
                    {item.logo ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={item.logo} alt="" height={22} className="h-[22px] w-auto" />
                    ) : (
                      item.name
                    )}
                  </a>
                  <i className="iwacu-gs-sep" aria-hidden />
                </span>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
