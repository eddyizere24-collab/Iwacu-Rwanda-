"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowRight, FileCheck2, HeartPulse, Landmark, LayoutGrid, Network, Scale, type LucideIcon } from "lucide-react";
import { useI18n } from "@/components/LocaleProvider";
import { GOV_INSTITUTIONS } from "@/lib/gov-institutions";

/**
 * Government-services showcase for the middle of the home page.
 * - Six slides that alternate green and yellow; each new slide opens from the centre as an
 *   Imigongo diamond. They move by themselves; touching or hovering holds the current slide.
 * - Tapping a slide asks Iwacu AI a ready question (event "iwacu:ask-ai"); the answer appears by itself.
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

export function GovServicesShowcase() {
  const { t } = useI18n();
  const [index, setIndex] = useState(0);
  const indexRef = useRef(0);
  indexRef.current = index;
  const [previous, setPrevious] = useState<number | null>(null);
  const [held, setHeld] = useState(false);
  const [still, setStill] = useState(false);
  const rootRef = useRef<HTMLElement | null>(null);
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) setStill(true);
  }, []);

  useEffect(() => {
    const node = rootRef.current;
    if (!node || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { threshold: 0.2 });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (held || still || !visible) return;
    const timer = window.setInterval(() => {
      if (document.visibilityState !== "visible") return;
      const current = indexRef.current;
      setPrevious(current);
      setIndex((current + 1) % SLIDES.length);
    }, ROTATE_MS);
    return () => window.clearInterval(timer);
  }, [held, still, visible]);

  useEffect(() => {
    if (previous === null) return;
    const timer = window.setTimeout(() => setPrevious(null), REVEAL_MS + 80);
    return () => window.clearTimeout(timer);
  }, [previous, index]);

  const strip = [...GOV_INSTITUTIONS, ...GOV_INSTITUTIONS];

  function askAi(question: string) {
    window.dispatchEvent(new CustomEvent("iwacu:ask-ai", { detail: { question } }));
  }

  return (
    <section
      ref={rootRef}
      aria-label={t("Serivisi za leta")}
      data-tone={SLIDES[index].tone}
      className="iwacu-gs mx-auto my-3 w-full max-w-3xl overflow-hidden rounded-2xl shadow-sm"
      onPointerEnter={(event) => event.pointerType === "mouse" && setHeld(true)}
      onPointerLeave={(event) => event.pointerType === "mouse" && setHeld(false)}
      onPointerDown={() => setHeld(true)}
      onPointerUp={() => setHeld(false)}
      onPointerCancel={() => setHeld(false)}
    >
      <div className="iwacu-gs-stage" aria-live="off">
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
                <p className="iwacu-gs-cta">
                  {t("Kanda ubaze Iwacu AI")}
                  <ArrowRight className="h-4 w-4" aria-hidden />
                </p>
              </div>
              <div className="iwacu-gs-emblem" aria-hidden>
                <span className="iwacu-gs-ring" />
                <span className="iwacu-gs-diamond" />
                <Icon className="iwacu-gs-icon" strokeWidth={1.6} />
              </div>
              {state === "active" && (
                <button
                  type="button"
                  className="iwacu-bare iwacu-gs-hit"
                  aria-label={`${t(slide.title)} ${t("Kanda ubaze Iwacu AI")}`}
                  onClick={() => askAi(slide.ask)}
                />
              )}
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
        <div className="iwacu-gs-track">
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
