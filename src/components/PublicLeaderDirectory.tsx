"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ChevronRight, Contact, Loader2, UserRound, X } from "lucide-react";
import { LeaderFeedbackForm } from "@/components/LeaderFeedbackForm";
import { useI18n } from "@/components/LocaleProvider";
// CHANGED 2026-11-05 CLAUDE: restored full component after a placeholder push; added verification date and profile link; see docs/HANDOFF.md
// CHANGED 2026-11-07 CLAUDE: chat-style list: one compact row per leader from district down to the chosen place
// (small photo, place, name); an empty row keeps its place when nobody is registered yet; tap a row for the full profile.
import type { PublicCandidate, PublicSharedLeader } from "@/lib/leaders/public-directory";
import { NATIONAL_LEADER, regionalLeaderForScope } from "@/lib/leaders/senior-leaders";
import type { SeniorLeaderCard } from "@/lib/leaders/senior-leaders";

export type LeaderPlaceCandidate = {
  scope_code: string;
  name_kiny: string;
  name_eng?: string | null;
  level: string;
  supported_probability?: number;
  /** 0-100, shown small beside the place (never the main message). */
  percent?: number;
};

type ApiPayload = {
  status?: string;
  unavailable?: boolean;
  candidates?: PublicCandidate[];
  shared_leaders?: PublicSharedLeader[];
  message_kiny?: string | null;
};

/** The page owns which place is shown (activeScope) so its header and this list always agree. */
type Props = {
  candidates: LeaderPlaceCandidate[];
  activeScope: string | null;
  onActiveChange: (scopeCode: string) => void;
  /** Places the engine resolved, by level (district..village). Only passed for the engine's own place. */
  levelPlaces?: Record<string, { name: string; scope_code: string }>;
  /** Optional heading; the home page keeps its own wording. */
  heading?: string;
};

const MAX_CANDIDATES = 3;
const LEVEL_ORDER = ["district", "sector", "cell", "village"];

type RowLeader = PublicCandidate["leaders"][number] | PublicSharedLeader;
type Row = { key: string; level: string; placeName: string; placeNameEng?: string | null; leader: RowLeader | null; percent?: number; scopeCode?: string };

function storageUrl(key: string | null): string | null {
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!base || !key) return null;
  const path = key.split("/").map(encodeURIComponent).join("/");
  return base.replace(/\/$/, "") + "/storage/v1/object/public/leader-photos/" + path;
}

export function levelName(level: string): string {
  return ({
    village: "Umudugudu",
    cell: "Akagari",
    sector: "Umurenge",
    district: "Akarere",
    province: "Intara",
  } as Record<string, string>)[level] ?? level;
}

/** One compact line per leader, like a chat list: small photo, place, name. Tap the line for the full profile. */
function LeaderRow({ row, onPhoto }: { row: Row; onPhoto: (photo: { src: string; alt: string }) => void }) {
  const { locale } = useI18n();
  const { leader } = row;
  const placeName = locale === "en" && row.placeNameEng ? row.placeNameEng : row.placeName;
  const positionTitle = leader
    ? locale === "en" ? leader.position.title_eng || leader.position.title_kiny
      : locale === "fr" ? leader.position.title_fra || leader.position.title_eng || leader.position.title_kiny
        : leader.position.title_kiny
    : "";
  const thumb = leader ? storageUrl(leader.profile.thumbnail_key || leader.profile.photo_key) : null;
  const full = leader ? storageUrl(leader.profile.photo_key) : null;
  const initials = leader
    ? leader.display_name.split(/\s+/).slice(0, 2).map((part) => part[0] ?? "").join("").toUpperCase()
    : "";

  const avatar = thumb ? (
    <button
      type="button"
      onClick={() => full && onPhoto({ src: full, alt: leader?.display_name ?? "" })}
      disabled={!full}
      className="h-[52px] w-[52px] shrink-0 overflow-hidden rounded-full border-2 border-[#FAD201] bg-muted"
      aria-label={leader ? "Reba ifoto nini ya" + " " + leader.display_name : undefined}
    >
      {/* Public photo key is present only on an approved and published profile. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={thumb} alt="" loading="lazy" className="h-full w-full object-cover" />
    </button>
  ) : (
    <div
      className="flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-full border-2 border-[#FAD201] bg-[#e3ede4] text-base font-bold text-[#20603D]"
      aria-hidden
    >
      {initials || <UserRound className="h-6 w-6" />}
    </div>
  );

  const text = (
    <div className="min-w-0 flex-1">
      <p className="truncate text-[11px] font-bold uppercase tracking-wide text-[#20603D]">
        {levelName(row.level)} · <span className="normal-case tracking-normal">{placeName}</span>
      </p>
      {leader ? (
        <>
          <p className="truncate text-base font-bold leading-tight text-[#10261C]">{leader.display_name}</p>
          <p className="truncate text-xs text-[#4A5D54]">{positionTitle}</p>
        </>
      ) : (
        <div aria-hidden>
          <div className="mt-1.5 h-4 w-3/5 rounded-full bg-[#e3e9e3]" />
          <div className="mt-1.5 h-3 w-2/5 rounded-full bg-[#eef1ec]" />
        </div>
      )}
    </div>
  );

  return (
    <li className="flex items-center gap-3 px-3.5 py-2.5">
      {avatar}
      {leader ? (
        <Link
          href={leader.appointment_id.startsWith("office-")
            ? "/abayobozi/aho/" + leader.appointment_id.slice("office-".length) + "?n=" + encodeURIComponent(row.placeName) + "&l=" + row.level
            : "/abayobozi/" + leader.appointment_id}
          className="flex min-h-[52px] min-w-0 flex-1 items-center gap-2"
          aria-label={"Reba umwirondoro wa" + " " + leader.display_name}
        >
          {text}
          <ChevronRight className="h-5 w-5 shrink-0 text-[#8a978f]" aria-hidden />
        </Link>
      ) : row.scopeCode ? (
        <Link
          href={"/abayobozi/aho/" + row.scopeCode + "?n=" + encodeURIComponent(row.placeName) + "&l=" + row.level}
          className="flex min-h-[52px] min-w-0 flex-1 items-center gap-2"
          aria-label={"Reba umwirondoro w'" + levelName(row.level) + " " + placeName}
        >
          {text}
          <ChevronRight className="h-5 w-5 shrink-0 text-[#8a978f]" aria-hidden />
        </Link>
      ) : (
        <div className="flex min-h-[52px] min-w-0 flex-1 items-center gap-2">{text}</div>
      )}
      {typeof row.percent === "number" && (
        <span className="shrink-0 self-start rounded-full bg-[#eef1ec] px-2 py-0.5 text-[11px] font-bold text-[#4A5D54]" title="Ukuntu twizeye aho uri">
          {row.percent}%
        </span>
      )}
    </li>
  );
}


type SeniorLocale = "rw" | "en" | "fr";

function SeniorLeaderRow({
  leader,
  locale,
  onPhoto,
  onContact,
}: {
  leader: SeniorLeaderCard;
  locale: SeniorLocale;
  onPhoto: (photo: { src: string; alt: string }) => void;
  onContact: (leader: SeniorLeaderCard) => void;
}) {
  const initials = leader.name.split(/\s+/).slice(0, 2).map((part) => part[0] ?? "").join("").toUpperCase();

  return (
    <li className="flex items-center gap-3 px-3.5 py-2.5">
      <button
        type="button"
        onClick={() => onPhoto({ src: leader.photoUrl, alt: leader.name })}
        className="relative h-[52px] w-[52px] shrink-0 overflow-hidden rounded-full border-2 border-[#FAD201] bg-muted"
        aria-label={"Reba ifoto ya " + leader.name}
      >
        <span className="absolute inset-0 flex items-center justify-center rounded-full bg-[#e3ede4] text-base font-bold text-[#20603D]" aria-hidden>
          {initials}
        </span>
        {/* Official public portrait from the relevant Government website. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={leader.photoUrl}
          alt=""
          loading="lazy"
          className="relative h-full w-full object-cover"
          onError={(event) => {
            event.currentTarget.style.display = "none";
          }}
        />
      </button>
      <div className="min-w-0 flex-1">
        <p className="truncate text-[11px] font-bold uppercase tracking-wide text-[#20603D]">
          {leader.unit[locale]}
        </p>
        <p className="truncate text-base font-bold leading-tight text-[#10261C]">{leader.name || initials}</p>
        <p className="truncate text-xs text-[#4A5D54]">{leader.title[locale]}</p>
      </div>
      <button
        type="button"
        onClick={() => onContact(leader)}
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[#20603D] hover:bg-[#e3ede4] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#20603D]"
        aria-label={locale === "en" ? "Contact details for " + leader.name : locale === "fr" ? "Coordonnées de " + leader.name : "Reba aho wavugana na " + leader.name}
        title={locale === "en" ? "Contact" : locale === "fr" ? "Contact" : "Itumanaho"}
      >
        <Contact className="h-5 w-5" aria-hidden />
      </button>
    </li>
  );
}

function SeniorContactsDialog({
  leader,
  locale,
  onClose,
}: {
  leader: SeniorLeaderCard;
  locale: SeniorLocale;
  onClose: () => void;
}) {
  const heading = locale === "en" ? "Official contact details" : locale === "fr" ? "Coordonnées officielles" : "Aho wavuganira n'ubuyobozi";
  const sourceLabel = locale === "en" ? "Official source" : locale === "fr" ? "Source officielle" : "Inkomoko yemewe";
  const closeLabel = locale === "en" ? "Close" : locale === "fr" ? "Fermer" : "Funga";

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={heading}
      className="fixed inset-0 z-[110] flex items-center justify-center bg-black/70 p-3"
      onClick={onClose}
    >
      <section
        className="max-h-[85vh] w-full max-w-md overflow-y-auto rounded-2xl bg-white p-4 text-[#10261C] shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-bold uppercase tracking-wide text-[#20603D]">{leader.unit[locale]}</p>
            <h3 className="mt-1 text-lg font-bold">{leader.name}</h3>
            <p className="text-sm text-[#4A5D54]">{leader.title[locale]}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full hover:bg-[#eef1ec]"
            aria-label={closeLabel}
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="mt-3 divide-y divide-[#e3e9e3] rounded-xl border border-[#e3e9e3]">
          {leader.contacts.map((contact) => {
            const href = contact.kind === "phone"
              ? "tel:" + contact.value.replace(/[^+0-9]/g, "")
              : contact.kind === "email"
                ? "mailto:" + contact.value
                : contact.value;
            const external = contact.kind === "website" || contact.kind === "social";
            return (
              <a
                key={contact.kind + ":" + contact.value}
                href={href}
                target={external ? "_blank" : undefined}
                rel={external ? "noopener noreferrer" : undefined}
                className="block break-words px-3 py-2.5 text-sm text-[#20603D] hover:bg-[#f3f7f3]"
              >
                <span className="block text-[11px] font-semibold text-[#64736a]">{contact.label}</span>
                <span className="font-semibold">{contact.value}</span>
              </a>
            );
          })}
        </div>
        {leader.note && <p className="mt-3 rounded-xl bg-[#f3f7f3] p-3 text-xs leading-5 text-[#4A5D54]">{leader.note[locale]}</p>}
        <a
          href={leader.sourceUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-3 inline-flex min-h-[40px] items-center text-sm font-bold text-[#20603D] underline"
        >
          {sourceLabel}
        </a>
      </section>
    </div>
  );
}

export function PublicLeaderDirectory({ candidates, activeScope, onActiveChange, levelPlaces, heading }: Props) {
  const { locale } = useI18n();
  const [shownCandidates, setShownCandidates] = useState<PublicCandidate[]>([]);
  const [sharedLeaders, setSharedLeaders] = useState<PublicSharedLeader[]>([]);
  const [loading, setLoading] = useState(false);
  const [unavailable, setUnavailable] = useState(false);
  const [selectedPhoto, setSelectedPhoto] = useState<{ src: string; alt: string } | null>(null);
  const [selectedSeniorContact, setSelectedSeniorContact] = useState<SeniorLeaderCard | null>(null);

  const normalizedCandidates = useMemo(() => {
    const seen = new Set<string>();
    return candidates
      .filter((candidate) => {
        if (!candidate.scope_code || seen.has(candidate.scope_code)) return false;
        seen.add(candidate.scope_code);
        return true;
      })
      .slice(0, MAX_CANDIDATES);
  }, [candidates]);

  const load = useCallback(async () => {
    if (!normalizedCandidates.length) return;
    setLoading(true);
    setUnavailable(false);
    try {
      const response = await fetch("/api/leader-directory", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        cache: "no-store",
        body: JSON.stringify({ candidates: normalizedCandidates }),
      });
      const payload = await response.json().catch(() => null) as ApiPayload | null;
      if (!response.ok || payload?.status !== "success") {
        throw new Error(payload?.message_kiny || "Serivisi y'abayobozi ntiri kuboneka.");
      }
      if (payload.unavailable) {
        setUnavailable(true);
        setShownCandidates([]);
        setSharedLeaders([]);
        return;
      }
      setShownCandidates(Array.isArray(payload.candidates) ? payload.candidates : []);
      setSharedLeaders(Array.isArray(payload.shared_leaders) ? payload.shared_leaders : []);
    } catch {
      setUnavailable(true);
    } finally {
      setLoading(false);
    }
  }, [normalizedCandidates]);

  useEffect(() => {
    setShownCandidates([]);
    setSharedLeaders([]);
    setUnavailable(false);
    if (normalizedCandidates.length) void load();
  }, [normalizedCandidates, load]);

  const effectiveScope =
    activeScope && normalizedCandidates.some((item) => item.scope_code === activeScope)
      ? activeScope
      : normalizedCandidates[0]?.scope_code ?? null;
  const activePlaceInfo =
    normalizedCandidates.find((item) => item.scope_code === effectiveScope) ?? normalizedCandidates[0] ?? null;
  const active = effectiveScope
    ? shownCandidates.find((item) => item.place.scope_code === effectiveScope) ?? null
    : null;
  const others = shownCandidates.filter((item) => item.place.scope_code !== effectiveScope);
  const regionalLeader = activePlaceInfo ? regionalLeaderForScope(activePlaceInfo.scope_code) : null;
  const exactLeaderIds = new Set(active?.leaders.map((leader) => leader.appointment_id) ?? []);
  const visibleShared = sharedLeaders.filter((leader) => !exactLeaderIds.has(leader.appointment_id));

  // One row per leader, from district down to the chosen place. A level with nobody yet keeps an empty row,
  // so the list has the same shape whether or not leaders have been registered.
  const unitsToShow = activePlaceInfo
    ? LEVEL_ORDER.slice(0, Math.max(LEVEL_ORDER.indexOf(activePlaceInfo.level), 0) + 1)
    : [];
  const rows: Row[] = [];
  for (const level of unitsToShow) {
    const found: Array<{ leader: RowLeader; placeName: string; placeNameEng?: string | null }> = [];
    let name: string | undefined = levelPlaces?.[level]?.name;
    let scopeCode: string | undefined = levelPlaces?.[level]?.scope_code;
    if (level === activePlaceInfo?.level && activePlaceInfo) {
      name = activePlaceInfo.name_kiny;
      scopeCode = activePlaceInfo.scope_code;
      for (const leader of active?.leaders ?? []) found.push({ leader, placeName: activePlaceInfo.name_kiny, placeNameEng: activePlaceInfo.name_eng });
    }
    for (const leader of visibleShared) {
      if (leader.place.level !== level) continue;
      name = name ?? leader.place.name_kiny;
      scopeCode = scopeCode ?? leader.place.scope_code;
      found.push({ leader, placeName: leader.place.name_kiny, placeNameEng: leader.place.name_eng });
    }
    if (!name) continue;
    const percent = level === activePlaceInfo?.level ? activePlaceInfo?.percent : undefined;
    if (found.length === 0) {
      rows.push({ key: level + "-empty", level, placeName: name, placeNameEng: level === activePlaceInfo?.level && activePlaceInfo ? activePlaceInfo.name_eng : undefined, leader: null, percent, scopeCode });
    } else {
      found.forEach((item, index) => {
        rows.push({
          key: level + "-" + item.leader.appointment_id,
          level,
          placeName: item.placeName,
          placeNameEng: item.placeNameEng,
          leader: item.leader,
          percent: index === 0 ? percent : undefined,
        });
      });
    }
  }
  const hasEmptyRow = rows.some((row) => row.leader === null);

  return (
    <div className="text-white">
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-2 px-1">
          <h3 className="font-display text-xl font-semibold tracking-tight">{heading ?? "Abayobozi b'aho uri"}</h3>
          {loading && <Loader2 className="h-4 w-4 animate-spin text-white/80" aria-label="Turimo gushaka" />}
        </div>

        <ul className="divide-y divide-[#e3e9e3] overflow-hidden rounded-[22px] bg-white shadow-[0_10px_28px_rgba(6,35,26,0.22)]">
          <SeniorLeaderRow
            leader={NATIONAL_LEADER}
            locale={locale}
            onPhoto={setSelectedPhoto}
            onContact={setSelectedSeniorContact}
          />
          {regionalLeader && (
            <SeniorLeaderRow
              leader={regionalLeader}
              locale={locale}
              onPhoto={setSelectedPhoto}
              onContact={setSelectedSeniorContact}
            />
          )}
          {rows.map((row) => (
            <LeaderRow key={row.key} row={row} onPhoto={setSelectedPhoto} />
          ))}
        </ul>

        {hasEmptyRow && !loading && !unavailable && active && (
          <details className="rounded-[22px] bg-white/95 px-4 text-[#10261C] shadow">
            <summary className="flex min-h-[44px] cursor-pointer items-center text-sm font-semibold text-[#20603D]">
              Tubwire umuyobozi
            </summary>
            <div className="pb-3">
              <LeaderFeedbackForm administrativeUnitId={active.place.id} />
            </div>
          </details>
        )}

        {others.length > 0 && (
          <details className="px-1">
            <summary className="flex min-h-[44px] cursor-pointer items-center text-sm font-semibold text-white/90">
              Ahandi hashoboka ({others.length})
            </summary>
            <div className="mt-1 flex flex-wrap gap-2 pb-1">
              {others.map((candidate) => {
                const percent = normalizedCandidates.find((item) => item.scope_code === candidate.place.scope_code)?.percent;
                return (
                  <button
                    key={candidate.place.scope_code}
                    type="button"
                    onClick={() => onActiveChange(candidate.place.scope_code)}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-white/40 bg-white/10 px-4 text-sm font-semibold text-white hover:bg-white/20"
                  >
                    <span>{locale === "en" && candidate.place.name_eng ? candidate.place.name_eng : candidate.place.name_kiny}</span>
                    {typeof percent === "number" && <span className="text-xs font-normal text-white/80">{percent}%</span>}
                  </button>
                );
              })}
            </div>
          </details>
        )}
      </div>

      {selectedSeniorContact && (
        <SeniorContactsDialog
          leader={selectedSeniorContact}
          locale={locale}
          onClose={() => setSelectedSeniorContact(null)}
        />
      )}

      {selectedPhoto && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={"Ifoto ya" + " " + selectedPhoto.alt}
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 p-3"
          onClick={() => setSelectedPhoto(null)}
        >
          <button
            type="button"
            onClick={() => setSelectedPhoto(null)}
            className="absolute right-4 top-4 flex h-11 w-11 items-center justify-center rounded-full bg-black/60 text-white"
            aria-label={"Funga ifoto"}
          >
            <X className="h-5 w-5" />
          </button>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={selectedPhoto.src}
            alt={selectedPhoto.alt}
            className="max-h-[90vh] max-w-full rounded-xl object-contain"
            onClick={(event) => event.stopPropagation()}
          />
        </div>
      )}
    </div>
  );
}
