import type { Metadata } from "next"
import Link from "next/link"
import { PublicNav } from "@/components/public-nav"
import { PartnerLogos } from "@/components/partner-logos"

export const metadata: Metadata = {
  title: {
    default: "LINAB — Ligue Nationale de Basketball du Gabon",
    template: "%s | LINAB",
  },
  description:
    "Calendrier, résultats, classements et statistiques des joueurs des championnats de la Ligue Nationale de Basketball du Gabon.",
}

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex flex-col bg-[#0d1f12] text-slate-100">
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#0d1f12]/90 backdrop-blur">
        <div className="mx-auto max-w-6xl px-4 h-14 flex items-center justify-between gap-3">
          <Link href="/" className="flex items-center gap-2.5 shrink-0 min-w-0">
            <img
              src="/linab-logo.png"
              alt="Logo LINAB"
              className="h-9 w-9 rounded-full object-cover ring-2 ring-[#1a5632] shrink-0"
            />
            <span className="leading-tight min-w-0">
              <span className="block text-xs font-bold truncate max-w-[180px] sm:max-w-none">
                Ligue Nationale de Basket-Ball
              </span>
              <span className="mt-0.5 inline-flex items-center gap-1 text-[10px] uppercase tracking-wider bg-white/10 text-slate-300 px-1.5 py-0.5 rounded-full">
                <svg viewBox="0 0 3 2" className="h-2.5 w-3.5 shrink-0" aria-hidden="true">
                  <rect width="3" height="0.667" y="0" fill="#009e60" />
                  <rect width="3" height="0.667" y="0.667" fill="#fcd116" />
                  <rect width="3" height="0.667" y="1.334" fill="#3a75c4" />
                </svg>
                Gabon Basketball
              </span>
            </span>
          </Link>
          <PublicNav className="hidden sm:flex" />
          <PartnerLogos />
        </div>
        {/* Mobile navigation row */}
        <div className="sm:hidden border-t border-white/5">
          <PublicNav className="mx-auto max-w-6xl px-4 h-11" />
        </div>
      </header>

      <main className="flex-1">{children}</main>

      <footer className="border-t border-white/10 bg-[#0a1810]">
        <div className="mx-auto max-w-6xl px-4 py-8 grid gap-8 sm:grid-cols-3">
          <div>
            <div className="flex items-center gap-2 mb-3">
              <img src="/linab-logo.png" alt="" className="h-7 w-7 rounded-full object-cover" />
              <span className="font-bold">LINAB</span>
            </div>
            <p className="text-sm text-slate-400 leading-relaxed">
              Ligue Nationale de Basketball du Gabon — affiliée à la FEGABAB.
              Gestion des licences, calendriers, résultats et statistiques.
            </p>
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-slate-500 mb-3">Navigation</p>
            <ul className="space-y-2 text-sm text-slate-400">
              <li><Link href="/calendrier" className="hover:text-white transition-colors">Calendrier &amp; Résultats</Link></li>
              <li><Link href="/classement" className="hover:text-white transition-colors">Classements</Link></li>
              <li><Link href="/stats" className="hover:text-white transition-colors">Statistiques joueurs</Link></li>
            </ul>
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-slate-500 mb-3">Plateforme</p>
            <ul className="space-y-2 text-sm text-slate-400">
              <li><Link href="/login" className="hover:text-white transition-colors">Back-office Linab</Link></li>
            </ul>
            <p className="mt-4 text-xs text-slate-600">
              © {new Date().getFullYear()} LINAB · Tous droits réservés
            </p>
          </div>
        </div>
      </footer>
    </div>
  )
}
