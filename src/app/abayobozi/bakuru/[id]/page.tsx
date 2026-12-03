import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ExternalLink, Phone, Mail, UserRound } from "lucide-react";
import { cookies } from "next/headers";
import { normalizeLocale } from "@/lib/i18n";
import { PRESIDENT_OFFICIAL_LINKS, presidentProfileSections } from "@/lib/assistant/president-knowledge";
import { VERIFIED_CONTACTS, VERIFIED_ON, allSeniorLeaders, seniorLeaderById } from "@/lib/leaders/senior-leaders";

// Profile of the President and of the head of a province (or the City of Kigali): same look as a district leader's page.
// Static: no database call, so it opens instantly.
export const dynamicParams = false;

export function generateStaticParams() {
  return allSeniorLeaders().map((leader) => ({ id: leader.id }));
}

type PageProps = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id } = await params;
  const leader = seniorLeaderById(id);
  if (!leader) return { title: "Umuyobozi ntabwo abonetse · Ubuyobozi Bwacu" };
  return { title: leader.name + " · " + leader.title.rw + " · Ubuyobozi Bwacu", description: leader.title.rw + " · " + leader.unit.rw };
}

function Bars({ widths }: { widths: string[] }) {
  return (
    <div className="mt-2 space-y-2" aria-hidden>
      {widths.map((w, i) => (
        <div key={i} className="h-3.5 rounded-full bg-[#eef1ec]" style={{ width: w }} />
      ))}
    </div>
  );
}

export default async function SeniorLeaderPage({ params }: PageProps) {
  const { id } = await params;
  const leader = seniorLeaderById(id);
  if (!leader) notFound();
  const cookieStore = await cookies();
  const locale = normalizeLocale(cookieStore.get("iwacu-locale")?.value);
  const lang = locale === "en" ? "en" : locale === "fr" ? "fr" : "rw";
  const initials = leader.name.split(/\s+/).slice(0, 2).map((part) => part[0] ?? "").join("").toUpperCase();
  const contacts = VERIFIED_CONTACTS[leader.id] ?? [];
  const isPresident = leader.id === "rwanda-president";
  const presidentSections = isPresident ? presidentProfileSections() : [];
  const officeLabel = { rw: "Aho akorera", en: "Office", fr: "Bureau" }[lang];
  const officeText = "Village Urugwiro, Kacyiru, Kigali";
  const noContactNote = {
    rw: "Nimero ya telefone na email by'ibiro ntibitangazwa ku mbuga zemewe, ni yo mpamvu bitagaragara hano.",
    en: "The office telephone number and email are not published on the official sites, so none is shown here.",
    fr: "Le téléphone et l'e-mail du bureau ne sont pas publiés sur les sites officiels ; aucun n'est donc affiché.",
  }[lang];

  return (
    <div className="mx-auto max-w-2xl px-4 py-6 sm:px-6 sm:py-10">
      <Link href="/" className="inline-flex min-h-[44px] items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-3.5 w-3.5" aria-hidden />
        <span>Subira ku bisubizo</span>
      </Link>

      <article className="mt-4 overflow-hidden rounded-[28px] border border-white/70 bg-card shadow-[0_18px_48px_rgba(6,35,26,0.16)]">
        <div className="photo-surface photo-canopy relative flex flex-col items-center gap-4 p-6 pt-8 sm:flex-row sm:items-start sm:p-8 sm:pt-10">
          <div className="ribbon-rwanda absolute inset-x-0 top-0 h-1.5" aria-hidden />
          {leader.photo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={leader.photo}
              alt={"Ifoto ya " + leader.name + ", " + leader.title.rw}
              width={180}
              height={180}
              className="h-[160px] w-[160px] shrink-0 rounded-full border-4 border-white/90 object-cover shadow-lg sm:h-[180px] sm:w-[180px]"
            />
          ) : (
            <div
              className="flex h-[160px] w-[160px] shrink-0 items-center justify-center rounded-full border-4 border-white/90 bg-[#e3ede4] text-4xl font-bold text-[#20603D] shadow-lg sm:h-[180px] sm:w-[180px]"
              aria-hidden
            >
              {initials || <UserRound className="h-14 w-14" />}
            </div>
          )}
          <div className="min-w-0 flex-1 text-center sm:text-left">
            <h1 className="font-display text-2xl font-semibold tracking-[-0.02em] text-white sm:text-4xl">{leader.name}</h1>
            <p className="mt-1 text-base text-white/95">{leader.title[lang]}</p>
            <p className="mt-1 text-sm text-white/85">{leader.unit[lang]}</p>
            <p className="mt-3 inline-flex items-center rounded-full bg-[#FAD201] px-3.5 py-1.5 text-[13px] font-bold text-[#06231A]">
              Yemejwe ku wa {leader.verifiedOn ?? VERIFIED_ON}
            </p>
          </div>
        </div>

        <div className="space-y-5 p-5 sm:p-6">
          {isPresident ? (
            <>
              {presidentSections.map((section) => (
                <section key={section.id}>
                  <h2 className="text-xs font-bold uppercase tracking-wide text-muted-foreground">{section.title[lang]}</h2>
                  <p className="mt-2 text-sm leading-relaxed text-foreground">{section.text[lang]}</p>
                </section>
              ))}
              <section>
                <h2 className="text-xs font-bold uppercase tracking-wide text-muted-foreground">{officeLabel}</h2>
                <p className="mt-2 text-sm text-foreground">{officeText}</p>
              </section>
            </>
          ) : (
            <>
          <section>
            <h2 className="text-xs font-bold uppercase tracking-wide text-muted-foreground">Amasaha y&apos;akazi</h2>
            <Bars widths={["45%"]} />
          </section>
              <section>
            <h2 className="text-xs font-bold uppercase tracking-wide text-muted-foreground">Imihigo</h2>
            <Bars widths={["90%", "75%", "60%"]} />
          </section>
              <section>
            <h2 className="text-xs font-bold uppercase tracking-wide text-muted-foreground">Ibiografi</h2>
            <Bars widths={["95%", "85%", "70%", "40%"]} />
          </section>
            </>
          )}
          <section>
            <h2 className="text-xs font-bold uppercase tracking-wide text-muted-foreground">Aho wahamagara</h2>
            <div className="mt-2 flex flex-wrap gap-2">
              {contacts.map((contact) => (
                <a
                  key={contact.type + contact.value}
                  href={contact.type === "email" ? "mailto:" + contact.value : "tel:" + contact.value}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-border px-3 text-xs font-semibold text-foreground hover:border-[#20603D] hover:bg-[#20603D]/5"
                >
                  {contact.type === "email" ? <Mail className="h-3.5 w-3.5" aria-hidden /> : <Phone className="h-3.5 w-3.5" aria-hidden />}
                  {contact.label}
                </a>
              ))}
              {isPresident
                ? PRESIDENT_OFFICIAL_LINKS.map((link) => (
                    <a
                      key={link.url}
                      href={link.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-border px-3 text-xs font-semibold text-foreground hover:border-[#20603D] hover:bg-[#20603D]/5"
                    >
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden />
                      {link.label}
                    </a>
                  ))
                : null}
              <a
                href={leader.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-border px-3 text-xs font-semibold text-foreground hover:border-[#20603D] hover:bg-[#20603D]/5"
              >
                <ExternalLink className="h-3.5 w-3.5" aria-hidden />
                Urubuga rwemewe
              </a>
            </div>
            {isPresident ? <p className="mt-2 text-[11px] text-muted-foreground">{noContactNote}</p> : null}
          </section>
        </div>
      </article>
    </div>
  );
}
