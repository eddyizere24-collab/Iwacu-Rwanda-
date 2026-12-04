"use client";

import { useCallback, useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { useI18n } from "@/components/LocaleProvider";

/**
 * Rotating showcase of the government services IWACU serves or will serve (MINALOC first).
 * Slides alternate green and yellow with a slow cross-fade. Items that are not built yet say
 * "Biraza vuba" in their label, so the page never claims something that does not exist.
 * `logo` is a slot for an official logo file placed in /public/brand/gov/ (owner supplies them).
 */
type Slide = {
  id: string;
  tone: "green" | "yellow";
  label: string;
  title: string;
  body: string;
  logo?: string;
  href?: string;
  linkLabel?: string;
};

const SLIDES: Slide[] = [
  {
    id: "minaloc",
    tone: "green",
    label: "MINALOC",
    title: "Menya abayobozi b'aho utuye",
    body: "Menya aho uri, ubone abayobozi kuva ku Mudugudu kugeza ku Karere, hamwe n'imbibi z'aho.",
  },
  {
    id: "mituweli",
    tone: "yellow",
    label: "Mituweli · Biraza vuba",
    title: "Kwishyura mituweli",
    body: "Tuzagufasha kwishyura mituweli no kureba uko uhagaze, ukoresheje telefone yawe.",
  },
  {
    id: "irembo",
    tone: "green",
    label: "Irembo · Biraza vuba",
    title: "Serivisi za leta wikorera",
    body: "Tuzagufasha gukora serivisi za Irembo intambwe ku yindi, uzisobanuriwe mu Kinyarwanda.",
  },
  {
    id: "amategeko",
    tone: "yellow",
    label: "Amategeko · Biraza vuba",
    title: "Amategeko asobanuye neza",
    body: "Iwacu AI izagusobanurira amategeko n'uburenganzira bwawe mu Kinyarwanda cyoroshye.",
  },
  {
    id: "inzego",
    tone: "green",
    label: "Inzego z'ubuyobozi",
    title: "Menya inzego z'ubuyobozi",
    body: "Reba uko inzego zikurikirana kuva ku Mudugudu kugera ku Gihugu, n'icyo buri rwego rukora.",
    href: "/rwanda-administration",
    linkLabel: "Soma byinshi",
  },
  {
    id: "zindi",
    tone: "yellow",
    label: "Serivisi zizongerwamo",
    title: "Serivisi za leta, hamwe",
    body: "Serivisi z'abaturage zizongerwamo uko tugenda twubaka, ngo buri wese azibone ahantu hamwe.",
  },
];

const ROTATE_MS = 6500;

export function GovServicesShowcase() {
  const { t } = useI18n();
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    // Visitors who asked their phone for less motion get a still first slide and manual arrows.
    if (typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      setPaused(true);
    }
  }, []);

  useEffect(() => {
    if (paused) return;
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") setIndex((current) => (current + 1) % SLIDES.length);
    }, ROTATE_MS);
    return () => window.clearInterval(timer);
  }, [paused]);

  const step = useCallback((delta: number) => {
    setIndex((current) => (current + delta + SLIDES.length) % SLIDES.length);
  }, []);

  return (
    <section
      aria-roledescription="carousel"
      aria-label={t("Serivisi za leta")}
      data-tone={SLIDES[index].tone}
      className="mx-auto my-3 w-full max-w-3xl overflow-hidden rounded-2xl shadow-sm"
    >
      <div className="iwacu-showcase-stage" aria-live={paused ? "polite" : "off"}>
        {SLIDES.map((slide, i) => {
          const active = i === index;
          return (
            <div
              key={slide.id}
              role="group"
              aria-roledescription="slide"
              aria-label={`${i + 1} / ${SLIDES.length}`}
              aria-hidden={!active}
              data-active={active}
              className={`iwacu-showcase-slide ${slide.tone === "green" ? "iwacu-showcase-green" : "iwacu-showcase-yellow"}`}
            >
              <div className="min-w-0 flex-1">
                <p className="iwacu-showcase-label">{t(slide.label)}</p>
                <h2 className="mt-1 text-xl font-bold leading-snug">{t(slide.title)}</h2>
                <p className="mt-1 text-sm leading-normal opacity-95">{t(slide.body)}</p>
                {slide.href && (
                  <a
                    href={slide.href}
                    tabIndex={active ? 0 : -1}
                    className="iwacu-bare mt-1 inline-flex min-h-[40px] items-center text-sm font-bold underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-current"
                  >
                    {t(slide.linkLabel ?? "Soma byinshi")}
                  </a>
                )}
              </div>
              {slide.logo && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={slide.logo} alt="" width={48} height={48} className="h-12 w-12 shrink-0 object-contain" />
              )}
            </div>
          );
        })}
      </div>
      <div className="iwacu-showcase-controls">
        <span className="text-[11px] font-bold tabular-nums">{index + 1} / {SLIDES.length}</span>
        <div className="flex items-center">
          <button type="button" className="iwacu-bare iwacu-showcase-btn" onClick={() => step(-1)} aria-label={t("Iyibanjirije")}>
            <ChevronLeft className="h-[18px] w-[18px]" aria-hidden />
          </button>
          <button
            type="button"
            className="iwacu-bare iwacu-showcase-btn"
            onClick={() => setPaused((value) => !value)}
            aria-label={paused ? t("Komeza") : t("Hagarika")}
            aria-pressed={paused}
          >
            {paused ? <Play className="h-[18px] w-[18px]" aria-hidden /> : <Pause className="h-[18px] w-[18px]" aria-hidden />}
          </button>
          <button type="button" className="iwacu-bare iwacu-showcase-btn" onClick={() => step(1)} aria-label={t("Itaha")}>
            <ChevronRight className="h-[18px] w-[18px]" aria-hidden />
          </button>
        </div>
      </div>
    </section>
  );
}
