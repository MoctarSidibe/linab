import Link from "next/link"
import { cn } from "@/lib/utils"
import type { PublicMatch } from "@/lib/public-data"

export function ClubLogo({
  logoUrl,
  name,
  size = 28,
  className,
}: {
  logoUrl?: string | null
  name: string
  size?: number
  className?: string
}) {
  return (
    <img
      src={logoUrl || "/linab-logo.png"}
      alt={`Logo ${name}`}
      width={size}
      height={size}
      className={cn("rounded-full object-cover ring-1 ring-white/15 bg-white shrink-0", className)}
    />
  )
}

export function SectionTitle({ children, action }: { children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="flex items-end justify-between gap-4 mb-4">
      <h2 className="text-lg sm:text-xl font-extrabold tracking-tight flex items-center gap-2.5">
        <span className="h-5 w-1.5 rounded-full bg-[#1a5632] inline-block" aria-hidden />
        {children}
      </h2>
      {action}
    </div>
  )
}

const DATE_FMT = new Intl.DateTimeFormat("fr-FR", { weekday: "short", day: "2-digit", month: "short" })

export function formatMatchDate(d: Date | string): string {
  return DATE_FMT.format(new Date(d)).replace(/\./g, "")
}

export function GameCard({
  match,
  championnatName,
  compact = false,
}: {
  match: PublicMatch
  championnatName: string
  compact?: boolean
}) {
  const played = match.scoreA != null && match.scoreB != null
  const winA = played && match.scoreA! > match.scoreB!
  const winB = played && match.scoreB! > match.scoreA!
  const draw = played && match.scoreA === match.scoreB

  const TeamRow = ({
    team, logoUrl, score, winner,
  }: { team: string; logoUrl?: string | null; score?: number | null; winner: boolean }) => (
    <div className="flex items-center justify-between gap-3 min-w-0">
      <span className="flex items-center gap-2 min-w-0">
        <ClubLogo logoUrl={logoUrl} name={team} size={compact ? 20 : 24} />
        <span
          className={cn(
            "truncate text-sm",
            winner ? "font-bold text-white" : "text-slate-300",
          )}
        >
          {team}
        </span>
      </span>
      <span className={cn("tabular-nums text-sm font-bold", winner ? "text-emerald-400" : draw ? "text-slate-200" : "text-slate-400")}>
        {played ? score : ""}
      </span>
    </div>
  )

  return (
    <article
      className={cn(
        "rounded-xl border border-white/10 bg-[#122a19] p-3.5 hover:border-white/20 transition-colors",
      )}
    >
      <div className="flex items-center justify-between gap-2 mb-2.5 text-[11px] uppercase tracking-wide">
        <span className="truncate text-emerald-400/90 font-semibold">{championnatName}</span>
        {played ? (
          <span className="shrink-0 rounded-full bg-white/10 px-2 py-0.5 font-semibold text-slate-300">Terminé</span>
        ) : (
          <span className="shrink-0 rounded-full bg-[#1a5632]/40 px-2 py-0.5 font-semibold text-emerald-300">
            J-{match.journee?.match(/\d+/)?.[0] ? `${match.journee!.match(/\d+/)![0]}` : "?"}
          </span>
        )}
      </div>
      <div className="space-y-2">
        <TeamRow team={match.equipeA} logoUrl={match.clubA?.logoUrl} score={match.scoreA} winner={winA} />
        <TeamRow team={match.equipeB} logoUrl={match.clubB?.logoUrl} score={match.scoreB} winner={winB} />
      </div>
      <div className="mt-2.5 pt-2 border-t border-white/5 flex items-center justify-between text-[11px] text-slate-500">
        <span>{formatMatchDate(match.date)} · {match.heure ?? "—"}</span>
        {!compact && match.lieu && <span className="truncate max-w-[55%]">{match.lieu}</span>}
      </div>
    </article>
  )
}

export function EmptyState({ title, hint }: { title: string; hint?: string }) {
  return (
    <div className="rounded-xl border border-dashed border-white/15 bg-white/[0.02] px-6 py-10 text-center">
      <p className="text-slate-300 font-medium">{title}</p>
      {hint && <p className="mt-1 text-sm text-slate-500">{hint}</p>}
    </div>
  )
}

export function ChampionnatLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-400 hover:text-emerald-300 transition-colors"
    >
      {children} →
    </Link>
  )
}
