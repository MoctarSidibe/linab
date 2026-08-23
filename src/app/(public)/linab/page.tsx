import type { Metadata } from "next"
import Link from "next/link"
import { loadProvinces, loadPublicSeason } from "@/lib/public-data"
import { playedRegularMatches } from "@/lib/classement"
import { ClubLogo, SectionTitle } from "@/components/public/ui"

export const revalidate = 60

export const metadata: Metadata = {
  title: "La LINAB",
  description:
    "Découvrez la Ligue Nationale de Basketball du Gabon : bureau exécutif, championnats, ligues provinciales et clubs affiliés.",
}

// Static fallbacks when a province has no uploaded logo (gCode G1..G9)
const PROVINCE_FALLBACK: Record<string, string> = {
  G1: "/provinces/estuaire.png",
  G2: "/provinces/haut-ogooue.png",
  G3: "/provinces/moyen-ogooue.png",
  G4: "/provinces/ngounie.png",
  G5: "/provinces/nyanga.png",
  G6: "/provinces/ogooue-ivindo.png",
  G7: "/provinces/ogooue-lolo.png",
  G8: "/provinces/ogooue-maritime.png",
  G9: "/provinces/woleu-ntem.png",
}

const GENDER_LABEL: Record<string, string> = { M: "Masculin", F: "Féminin" }

interface BureauMember {
  role: string
  name: string
  accent: string
}

const BUREAU: BureauMember[] = [
  { role: "Président", name: "Jean Gabin NZENG", accent: "from-emerald-400 to-emerald-600" },
  { role: "Vice-Président 1", name: "Loic DILINDI", accent: "from-sky-400 to-sky-600" },
  { role: "Vice-Président 2", name: "Jules Landry LIGNABOU", accent: "from-sky-400 to-sky-600" },
  { role: "Secrétaire Générale", name: "Evrard MOUNNGUENGUI NYOGA", accent: "from-violet-400 to-violet-600" },
  { role: "Secrétaire Général Adjoint", name: "Anais-Ingrid ANOTO", accent: "from-violet-400 to-violet-600" },
  { role: "Trésorière Générale", name: "Patricke Jauvya Diandra FEYGHE N'DONG", accent: "from-amber-400 to-amber-600" },
  { role: "Trésorier Général Adjoint", name: "Gaspard ABOGHE NKOUELE", accent: "from-amber-400 to-amber-600" },
  { role: "Conseiller Juridique", name: "Stessy Persiano NDINGA", accent: "from-rose-400 to-rose-600" },
  { role: "Délégué à la Communication", name: "Irice Muriel IPANDY MPAGA", accent: "from-teal-400 to-teal-600" },
]

function initials(name: string): string {
  const parts = name.trim().split(/\s+/)
  const first = parts[0]?.[0] ?? ""
  const last = parts.length > 1 ? parts[parts.length - 1][0] : ""
  return (first + last).toUpperCase()
}

function Connector({ wide = false }: { wide?: boolean }) {
  return (
    <div className="relative my-6 flex justify-center" aria-hidden>
      <div className={`h-6 w-px bg-white/15`} />
      {wide && (
        <>
          <div className="absolute top-0 left-1/2 h-px w-[min(36rem,80%)] -translate-x-1/2 bg-white/10" />
          <div className="absolute bottom-0 left-1/2 h-px w-[min(36rem,80%)] -translate-x-1/2 bg-white/10" />
        </>
      )}
    </div>
  )
}

function MemberCard({
  m,
  featured = false,
  compact = false,
}: {
  m: BureauMember
  featured?: boolean
  compact?: boolean
}) {
  return (
    <article
      className={`group relative rounded-xl border bg-gradient-to-b from-[#173322] to-[#122a19] text-center transition-colors ${
        featured
          ? "w-full max-w-sm border-emerald-400/40 px-8 py-7 shadow-xl shadow-emerald-950/30"
          : "border-white/10 hover:border-white/25 p-5"
      }`}
    >
      <span
        className={`relative mx-auto flex items-center justify-center rounded-full bg-gradient-to-br ${m.accent} font-black text-white shadow-lg ${
          featured ? "h-20 w-20 text-xl ring-4 ring-emerald-400/25" : compact ? "h-12 w-12 text-xs" : "h-16 w-16 text-base"
        }`}
        aria-hidden
      >
        {initials(m.name)}
        {featured && (
          <span className="absolute -right-1 -top-1 flex h-6 w-6 items-center justify-center rounded-full bg-white text-[#1a5632] shadow">
            <svg viewBox="0 0 24 24" fill="currentColor" className="h-3.5 w-3.5">
              <path d="M12 2l2.9 6.26L21 9.27l-5 4.87L17.18 21 12 17.77 6.82 21 8 14.14l-5-4.87 6.1-1.01z" />
            </svg>
          </span>
        )}
      </span>
      <p className={`mt-3 font-bold uppercase tracking-widest ${featured ? "text-xs text-emerald-300" : "text-[10px] text-emerald-400/90"}`}>
        {m.role}
      </p>
      <p className={`mt-1 font-semibold leading-snug text-white ${featured ? "text-lg" : "text-sm"}`}>
        {m.name}
      </p>
    </article>
  )
}

export default async function LinabPage() {
  const { saison, championnats } = await loadPublicSeason()
  const provinces = await loadProvinces()

  const seen = new Set<string>()
  const clubs = championnats
    .flatMap((c) => c.clubs)
    .filter((cl) => {
      if (seen.has(cl.name)) return false
      seen.add(cl.name)
      return true
    })
    .sort((a, b) => a.name.localeCompare(b.name))

  return (
    <div className="mx-auto max-w-6xl px-4 pt-5 pb-8 space-y-12">
      <header>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">La Ligue Nationale de Basket-Ball</h1>
      </header>

      {/* Bureau exécutif — organigramme hiérarchique */}
      <section>
        <SectionTitle>Bureau Exécutif</SectionTitle>
        <p className="-mt-2 mb-8 text-sm text-slate-400">
          L'organigramme de la Ligue Nationale de Basketball du Gabon.
        </p>

        {/* Niveau 1 — Présidence */}
        <div className="flex justify-center">
          {(() => {
            const p = BUREAU[0]
            return (
              <MemberCard m={p} featured />
            )
          })()}
        </div>

        <Connector />

        {/* Niveau 2 — Vice-présidences */}
        <div className="mx-auto grid max-w-xl grid-cols-1 gap-3 sm:grid-cols-2">
          {BUREAU.slice(1, 3).map((m) => (
            <MemberCard key={m.name} m={m} />
          ))}
        </div>

        <Connector wide />

        {/* Niveau 3 — Secrétariat général & Trésorerie */}
        <div className="mx-auto grid max-w-xl grid-cols-1 gap-3 sm:grid-cols-2">
          {BUREAU.slice(3, 5).map((m) => (
            <MemberCard key={m.name} m={m} />
          ))}
        </div>

        <Connector wide />

        {/* Niveau 4 — Adoints & conseil */}
        <p className="mb-4 text-center text-[11px] font-semibold uppercase tracking-widest text-slate-500">
          Conseil &amp; appui
        </p>
        <div className="mx-auto grid max-w-5xl grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {BUREAU.slice(5).map((m) => (
            <MemberCard key={m.name} m={m} compact />
          ))}
        </div>
      </section>

      {/* Championnats */}
      <section>
        <SectionTitle>Nos Championnats</SectionTitle>
        {championnats.length === 0 ? (
          <p className="text-sm text-slate-500">Aucun championnat publié pour le moment.</p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {championnats.map((c) => {
              const played = playedRegularMatches(c.matches).length
              return (
                <article key={c.id} className="rounded-xl border border-white/10 bg-[#122a19] p-5 hover:border-white/20 transition-colors">
                  <div className="flex items-center gap-3 mb-3">
                    <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#1a5632]/40 text-emerald-300">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5" aria-hidden>
                        <path d="M8 21h8M12 17v4M7 4h10v6a5 5 0 0 1-10 0V4z" />
                        <path d="M7 6H4a1 1 0 0 0-1 1 4 4 0 0 0 4 4M17 6h3a1 1 0 0 1 1 1 4 4 0 0 1-4 4" />
                      </svg>
                    </span>
                    <h3 className="font-bold leading-tight">{c.name}</h3>
                  </div>
                  <ul className="space-y-1.5 text-sm text-slate-400">
                    <li>Catégorie : <span className="text-slate-200 font-medium">{GENDER_LABEL[c.gender] ?? c.gender}</span></li>
                    <li>Clubs engagés : <span className="text-slate-200 font-medium tabular-nums">{c.clubs.length}</span></li>
                    <li>Matchs joués : <span className="text-slate-200 font-medium tabular-nums">{played} / {c.matches.length}</span></li>
                  </ul>
                  <Link href="/calendrier" className="mt-4 inline-flex text-xs font-semibold text-emerald-400 hover:text-emerald-300 transition-colors">
                    Voir le calendrier →
                  </Link>
                </article>
              )
            })}
          </div>
        )}
        {saison && (
          <p className="mt-3 text-xs text-slate-500">Saison en cours : {saison.label}</p>
        )}
      </section>

      {/* Ligues provinciales */}
      <section>
        <SectionTitle>Ligues Provinciales</SectionTitle>
        <p className="-mt-2 mb-4 text-sm text-slate-400">
          La LINAB s'appuie sur neuf ligues provinciales couvrant l'ensemble du territoire.
        </p>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {provinces.map((p) => (
            <div key={p.code} className="rounded-xl border border-white/10 bg-[#122a19] p-4 flex flex-col items-center text-center gap-2.5 hover:border-white/20 transition-colors">
              <img
                src={p.logoUrl || PROVINCE_FALLBACK[p.gCode ?? ""] || "/linab-logo.png"}
                alt={`Logo ${p.description ?? p.code}`}
                className="h-14 w-14 rounded-full object-cover bg-white ring-1 ring-white/15"
              />
              <span className="text-xs font-semibold text-slate-200 leading-tight">{p.description ?? p.code}</span>
            </div>
          ))}
        </div>
      </section>

      {/* Clubs */}
      <section>
        <SectionTitle>Nos Clubs</SectionTitle>
        {clubs.length === 0 ? (
          <p className="text-sm text-slate-500">Aucun club affilié publié pour le moment.</p>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {clubs.map((cl) => (
              <div key={cl.id} className="rounded-xl border border-white/10 bg-[#122a19] px-4 py-3.5 flex items-center gap-3 hover:border-white/20 transition-colors">
                <ClubLogo logoUrl={cl.logoUrl} name={cl.name} size={34} />
                <span className="text-sm font-semibold truncate">{cl.name}</span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
