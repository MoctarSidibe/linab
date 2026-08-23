"use client"

import { useMemo, useState } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { useToast } from "@/components/ui/toast"
import { Pencil, Trash2, Save, X, Trophy, CalendarPlus, CalendarDays, ListOrdered, Star, BarChart3, Plus, CalendarCheck, Hash, Users, MapPin } from "lucide-react"
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from "@/components/ui/select"
import { cn } from "@/lib/utils"
import { findClubMatch } from "@/lib/team-match"
import {
  computeFormByTeam,
  computePlayerAverages,
  computeStandings,
  regularSeasonComplete as regularSeasonCompleteFn,
  resolveTeamName,
} from "@/lib/classement"
import type { PlayerAggRow } from "@/lib/classement"

interface MatchStatsRow {
  q1A: number | null; q2A: number | null; q3A: number | null; q4A: number | null
  q1B: number | null; q2B: number | null; q3B: number | null; q4B: number | null
  twoMadeA: number | null; twoAttA: number | null; threeMadeA: number | null; threeAttA: number | null
  ftMadeA: number | null; ftAttA: number | null
  twoMadeB: number | null; twoAttB: number | null; threeMadeB: number | null; threeAttB: number | null
  ftMadeB: number | null; ftAttB: number | null
  orbA: number | null; drbA: number | null; orbB: number | null; drbB: number | null
  astA: number | null; stlA: number | null; blkA: number | null; tovA: number | null; foulsA: number | null
  astB: number | null; stlB: number | null; blkB: number | null; tovB: number | null; foulsB: number | null
}

interface PlayerStatLine {
  id: string
  matchId: string
  playerId: string
  minutes: number | null
  started: boolean | null
  twoMade: number | null; twoAtt: number | null
  threeMade: number | null; threeAtt: number | null
  ftMade: number | null; ftAtt: number | null
  orb: number | null; drb: number | null
  ast: number | null; stl: number | null; blk: number | null
  tov: number | null; fouls: number | null
  player: { id: string; firstName: string; lastName: string; clubId?: string }
}

interface MatchRow {
  id: string
  numero: number | null
  journee: string | null
  phase: string | null
  date: Date
  heure: string | null
  lieu: string | null
  equipeA: string
  equipeB: string
  scoreA: number | null
  scoreB: number | null
  vainqueur: string | null
  objectif: string | null
  clubAId?: string | null
  clubBId?: string | null
  stats?: MatchStatsRow | null
  playerStats?: PlayerStatLine[]
}

interface ChampionnatWithMatches {
  id: string
  name: string
  gender: "HOMME" | "FEMME"
  matches: MatchRow[]
  _count: { matches: number }
}

interface ClubRow {
  id: string
  name: string
  code: string
  championnatId: string | null
  logoUrl?: string | null
}

interface SaisonRow {
  id: string
  label: string
  active: boolean
}

export interface RosterPlayer {
  id: string
  firstName: string
  lastName: string
  position: string | null
  clubId: string
}

interface Props {
  saisons: SaisonRow[]
  activeSaisonId: string | null
  championnats: ChampionnatWithMatches[]
  clubs: ClubRow[]
  canEditAll: boolean
  roster: RosterPlayer[]
}

function fmtDate(d: Date | string) {
  return new Date(d).toLocaleDateString("fr-FR", { day: "2-digit", month: "2-digit", year: "numeric" })
}

const emptyMatchForm = {
  phase: "",
  journee: "",
  lieu: "",
  lieuCustom: false,
  lieuText: "",
  date: "",
  time: "",
  teamA: "",
  teamB: "",
}

const PLACEHOLDER_TEAMS = ["1er", "2ème", "3ème", "4ème", "Vainqueur 1", "Vainqueur 2"]

// Canonical competition structure (as per official LINAB calendars)
const PHASE_ORDER = [
  "Fenêtre 1 & 2",
  "Fenêtre 3 & 4",
  "Play-off — Demi-finales (au meilleur des 3)",
  "Play-off — Finale (au meilleur des 3)",
]

// Major Gabonese cities (venues)
const VILLES_GABON = [
  "Libreville",
  "Port-Gentil",
  "Franceville",
  "Oyem",
  "Moanda",
  "Lambaréné",
  "Mouila",
  "Tchibanga",
  "Koulamoutou",
  "Makokou",
  "Bitam",
  "Gamba",
  "Ntoum",
  "Booué",
]

function fmtJournée(n: number) {
  return n === 1 ? "1ère journée" : `${n}ème journée`
}

function uniq<T>(arr: T[]): T[] {
  return Array.from(new Set(arr))
}

// Small club crest; falls back to the LINAB logo like the Clubs page
function ClubAvatar({ src, size = 20 }: { src?: string | null; size?: number }) {
  return (
    <img
      src={src || "/linab-logo.png"}
      alt=""
      aria-hidden
      style={{ width: size, height: size }}
      className="shrink-0 rounded bg-white object-contain p-px"
      loading="lazy"
    />
  )
}

export function CalendrierClient({ saisons, activeSaisonId, championnats, clubs, canEditAll, roster }: Props) {
  const router = useRouter()
  const { addToast } = useToast()
  const [activeId, setActiveId] = useState(championnats[0]?.id ?? "")
  const [view, setView] = useState<"calendrier" | "classement" | "joueurs">("calendrier")
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editScores, setEditScores] = useState({ a: "", b: "" })
  const [saving, setSaving] = useState(false)
  const [showAdd, setShowAdd] = useState(false)
  const [form, setForm] = useState(emptyMatchForm)
  const [statsMatch, setStatsMatch] = useState<MatchRow | null>(null)
  const [showSeasonForm, setShowSeasonForm] = useState(false)
  const [seasonYear, setSeasonYear] = useState("")
  const [savingSaison, setSavingSaison] = useState(false)
  const [playerClubFilter, setPlayerClubFilter] = useState("all")

  // Seasons selectable for creation: current year ± range, minus existing ones
  const yearOptions = useMemo(() => {
    const now = new Date().getFullYear()
    const taken = new Set(saisons.map((s) => Number(s.label.split("-")[0])))
    const out: string[] = []
    for (let y = now - 3; y <= now + 8; y++) {
      if (!taken.has(y)) out.push(String(y))
    }
    return out
  }, [saisons])

  const active = championnats.find((c) => c.id === activeId)
  const matches = useMemo(() => active?.matches ?? [], [active])
  const selectedSaison = saisons.find((s) => s.id === activeSaisonId)

  // Club crest lookup by match-side link (clubAId / clubBId)
  const clubLogoById = useMemo(() => {
    const map = new Map<string, string | null>()
    for (const c of clubs) map.set(c.id, c.logoUrl ?? null)
    return map
  }, [clubs])

  // Crest for a calendar team: prefer the club link, fall back to fuzzy name match
  // (imported sheets spell names differently: «GALAXIE»/«GALAXY», «NEW ANGEL»/«NEW-ANGEL»)
  const logoForTeam = (teamName: string, clubId?: string | null): string | null | undefined => {
    if (clubId && clubLogoById.has(clubId)) return clubLogoById.get(clubId)
    const clean = teamName.replace(/\s*\(.*\)\s*$/, "").trim()
    const matched =
      activeClubs.find((c) => c.name === clean)?.name ??
      findClubMatch(clean, activeClubs.map((c) => c.name))
    return activeClubs.find((c) => c.name === matched)?.logoUrl ?? undefined
  }

  async function activateSelectedSaison() {
    if (!activeSaisonId) return
    try {
      const res = await fetch(`/api/admin/saisons/${activeSaisonId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ active: true }),
      })
      if (!res.ok) {
        const data = await res.json()
        throw new Error(data.error || "Erreur")
      }
      addToast(`${selectedSaison?.label} est désormais la saison actuelle`, "success")
      router.refresh()
    } catch (err: unknown) {
      addToast(err instanceof Error ? err.message : "Erreur", "error")
    }
  }

  // A play-off slot ("1er", "Vainqueur 1"...) must stay a placeholder until every
  // regular-season game has been played — otherwise future games would display
  // club names based on provisional standings. (Shared logic: src/lib/classement.ts)
  const regularSeasonComplete = useMemo(() => regularSeasonCompleteFn(matches), [matches])

  // Live standings — FIBA rules (win 2 / loss 1 / draw 2), head-to-head tiebreaks
  const standings = useMemo(() => computeStandings(matches), [matches])

  // Chronological results per team → last 5 + current streak (NBA-style)
  const formByTeam = useMemo(() => computeFormByTeam(matches), [matches])

  const resolveTeam = (name: string): string =>
    resolveTeamName(name, standings, regularSeasonComplete)

  // ── Player stats aggregation (NBA-style season averages) ────────
  const playerClubById = useMemo(() => {
    const map = new Map<string, string>()
    for (const r of roster) map.set(r.id, r.clubId)
    return map
  }, [roster])

  const playerAgg = useMemo(
    () =>
      computePlayerAverages(matches, {
        clubNameOf: (pid) => {
          const rp = roster.find((r) => r.id === pid)
          return clubs.find((c) => c.id === (rp?.clubId ?? playerClubById.get(pid)))?.name ?? "—"
        },
        positionOf: (pid) => roster.find((r) => r.id === pid)?.position ?? null,
      }),
    [matches, roster, clubs, playerClubById],
  )

  const filteredPlayerAgg = useMemo(
    () =>
      playerClubFilter === "all"
        ? playerAgg
        : playerAgg.filter((a) => {
            const pid = a.playerId
            const rp = roster.find((r) => r.id === pid)
            return rp?.clubId === playerClubFilter
          }),
    [playerAgg, playerClubFilter, roster],
  )

  async function saveScore(match: MatchRow) {
    setSaving(true)
    try {
      const res = await fetch(`/api/admin/matches/${match.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          scoreA: editScores.a === "" ? null : Number(editScores.a),
          scoreB: editScores.b === "" ? null : Number(editScores.b),
        }),
      })
      if (!res.ok) {
        const data = await res.json()
        throw new Error(data.error || "Erreur")
      }
      addToast("Résultat enregistré", "success")
      setEditingId(null)
      router.refresh()
    } catch (err: unknown) {
      addToast(err instanceof Error ? err.message : "Erreur lors de l'enregistrement", "error")
    } finally {
      setSaving(false)
    }
  }

  // ── Add-match form: dropdown sources ─────────────────────────────
  const activeClubs = clubs.filter((c) => c.championnatId === activeId)
  const isPlayoffPhase = form.phase.startsWith("Play-off")

  // Phases: canonical order first, then any custom ones used in this championnat
  const phaseOptions = (() => {
    const existing = uniq(matches.map((m) => m.phase).filter((p): p is string => !!p))
    return uniq([...PHASE_ORDER, ...existing.filter((p) => !PHASE_ORDER.includes(p)).sort()])
  })()

  // Journées: regular ("Nème journée") and play-off ("Match N") kept separate
  const journeeNum = (j: string) => Number(j.match(/^(\d+)/)?.[1] ?? 0)
  const regularJournees = matches
    .map((m) => m.journee)
    .filter((j): j is string => !!j && /journée/i.test(j))
    .sort((a, b) => journeeNum(a) - journeeNum(b) || a.localeCompare(b))
  const matchJournees = matches
    .map((m) => m.journee)
    .filter((j): j is string => !!j && /^match\s/i.test(j))
    .sort((a, b) => journeeNum(a) - journeeNum(b) || a.localeCompare(b))

  const nextJournee = (() => {
    const nums = regularJournees.map((j) => journeeNum(j)).filter(Boolean)
    return fmtJournée((nums.length ? Math.max(...nums) : 0) + 1)
  })()

  // Venues: Gabon cities (canonical) + venues already used but not in the list.
  // Values are uppercased on submit so they group with imported "LIBREVILLE"-style data.
  const { villesGabon, autresLieux } = (() => {
    const existing = uniq(matches.map((m) => m.lieu).filter((l): l is string => !!l))
    const existingUpper = new Set(existing.map((l) => l.toUpperCase()))
    return {
      villesGabon: VILLES_GABON.filter((v) => !existingUpper.has(v.toUpperCase())),
      autresLieux: existing,
    }
  })()

  const nextNumero = Math.max(0, ...matches.map((m) => m.numero ?? 0)) + 1

  function resetMatchForm() {
    setForm(emptyMatchForm)
    setShowAdd(false)
  }

  async function addMatch(e: React.FormEvent) {
    e.preventDefault()
    if (!active) return
    if (!form.date) {
      addToast("La date est obligatoire", "error")
      return
    }
    if (!form.teamA || !form.teamB) {
      addToast("Sélectionnez les deux équipes", "error")
      return
    }
    if (form.teamA === form.teamB) {
      addToast("Les deux équipes doivent être différentes", "error")
      return
    }
    if (form.lieu === "__new__" && !form.lieuText.trim()) {
      addToast("Indiquez le lieu", "error")
      return
    }
    setSaving(true)
    try {
      const res = await fetch("/api/admin/matches", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          championnatId: active.id,
          phase: form.phase || null,
          journee: form.journee || null,
          date: form.date,
          heure: form.time,
          lieu: (form.lieu === "__new__" ? form.lieuText.trim() : form.lieu || "").toUpperCase() || null,
          ...(isPlayoffPhase
            ? { placeholderA: form.teamA, placeholderB: form.teamB }
            : { clubAId: form.teamA, clubBId: form.teamB }),
        }),
      })
      if (!res.ok) {
        const data = await res.json()
        throw new Error(data.error || "Erreur")
      }
      addToast(`Match n°${nextNumero} ajouté au calendrier`, "success")
      resetMatchForm()
      router.refresh()
    } catch (err: unknown) {
      addToast(err instanceof Error ? err.message : "Erreur lors de l'ajout", "error")
    } finally {
      setSaving(false)
    }
  }

  async function removeMatch(m: MatchRow) {
    if (!confirm(`Supprimer le match n°${m.numero ?? "?"} « ${m.equipeA} vs ${m.equipeB} » du calendrier ?`)) return
    const res = await fetch(`/api/admin/matches/${m.id}`, { method: "DELETE" })
    if (!res.ok) {
      const data = await res.json()
      addToast(data.error || "Erreur", "error")
      return
    }
    addToast("Match supprimé", "success")
    router.refresh()
  }

  const inputCls = "h-8 text-sm"

  // Group by phase → journée/date
  const phases = useMemo(() => {
    const map = new Map<string, Map<string, MatchRow[]>>()
    for (const m of matches) {
      const phase = m.phase || "Matchs"
      const dayKey = `${m.journee ? m.journee + " — " : ""}${fmtDate(m.date)}`
      if (!map.has(phase)) map.set(phase, new Map())
      const days = map.get(phase)!
      if (!days.has(dayKey)) days.set(dayKey, [])
      days.get(dayKey)!.push(m)
    }
    return Array.from(map.entries()).map(([phase, days]) => ({ phase, days: Array.from(days.entries()) }))
  }, [matches])

  return (
    <div className="space-y-4">
      {/* Season selector */}
      <div className="flex items-center gap-2">
        <span className="text-xs font-semibold uppercase tracking-wide text-gray-400 shrink-0">Saison</span>
        <Select
          value={activeSaisonId ?? ""}
          onValueChange={(id) => router.replace(`/dashboard/super-admin/calendrier?saison=${id}`, { scroll: false })}
        >
          <SelectTrigger className="h-8 w-[150px] text-sm min-w-0">
            <SelectValue placeholder="Saison" />
          </SelectTrigger>
          <SelectContent>
            {saisons.map((s) => (
              <SelectItem key={s.id} value={s.id}>
                {s.label}{s.active ? " (actuelle)" : ""}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {canEditAll && (
          <Button
            variant="outline"
            size="icon"
            className="h-8 w-8 shrink-0"
            aria-label="Nouvelle saison"
            title="Nouvelle saison"
            onClick={() => { setShowSeasonForm((v) => !v); setSeasonYear(yearOptions[0] ?? "") }}
          >
            <Plus className="h-3.5 w-3.5 text-[#1a5632]" />
          </Button>
        )}
        {canEditAll && selectedSaison && !selectedSaison.active && (
          <Button variant="outline" size="sm" className="h-8 shrink-0" onClick={activateSelectedSaison}>
            <CalendarCheck className="h-3.5 w-3.5 mr-1.5 text-[#1a5632]" />
            Définir comme saison actuelle
          </Button>
        )}
        {canEditAll && showSeasonForm && (
          <div className="flex items-center gap-2 rounded-md border border-dashed bg-white px-2 py-1">
            <span className="text-xs font-semibold uppercase tracking-wide text-gray-400 shrink-0">Nouvelle</span>
            <Select value={seasonYear} onValueChange={setSeasonYear}>
              <SelectTrigger className="h-7 w-[130px] min-w-0 text-sm">
                <SelectValue placeholder="Année" />
              </SelectTrigger>
              <SelectContent className="max-h-64">
                {yearOptions.length === 0 && (
                  <div className="px-3 py-2 text-xs text-gray-400">Toutes les saisons existent déjà</div>
                )}
                {yearOptions.map((y) => (
                  <SelectItem key={y} value={y}>{y}-{Number(y) + 1}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button
              size="sm"
              className="h-7 bg-[#1a5632] hover:bg-[#14522b]"
              disabled={!seasonYear || savingSaison}
              onClick={async () => {
                const label = `${seasonYear}-${Number(seasonYear) + 1}`
                setSavingSaison(true)
                try {
                  const res = await fetch("/api/admin/saisons", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ label }),
                  })
                  const data = await res.json()
                  if (!res.ok) throw new Error(data.error || "Erreur")
                  addToast(`Saison ${data.label} créée`, "success")
                  setShowSeasonForm(false)
                  router.refresh()
                } catch (err: unknown) {
                  addToast(err instanceof Error ? err.message : "Erreur lors de la création", "error")
                } finally {
                  setSavingSaison(false)
                }
              }}
            >
              Créer
            </Button>
            <Button size="icon" variant="ghost" className="h-7 w-7 shrink-0" onClick={() => setShowSeasonForm(false)} aria-label="Annuler">
              <X className="h-3.5 w-3.5" />
            </Button>
          </div>
        )}
      </div>

      {/* Championnat tabs */}
      <div className="flex flex-wrap items-center gap-2">
        {championnats.map((c) => (
          <button
            key={c.id}
            onClick={() => { setActiveId(c.id); resetMatchForm(); setEditingId(null) }}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm transition-colors",
              c.id === activeId
                ? "border-[#4f46e5] bg-[#4f46e5] text-white font-medium"
                : "border-gray-200 bg-white text-gray-600 hover:border-[#4f46e5]/40"
            )}
          >
            <Trophy className={cn("h-3.5 w-3.5", c.gender === "HOMME" ? "text-blue-600" : "text-rose-600")} />
            {c.name}
            <span className={cn("text-xs", c.id === activeId ? "text-white/80" : "text-gray-400")}>({c._count.matches})</span>
          </button>
        ))}
      </div>

      {!active && (
        <p className="text-sm text-gray-400 italic py-8 text-center border border-dashed rounded-md">
          Aucun championnat pour cette saison. Créez-en un sur la page Championnats.
        </p>
      )}

      {active && (
        <>
          {/* View switcher: Calendrier / Classement / Stats Joueurs */}
          <div className="inline-flex rounded-full border border-gray-200 bg-white p-0.5">
            {([
              ["calendrier", "Calendrier", CalendarDays],
              ["classement", "Classement", ListOrdered],
              ["joueurs", "Stats Joueurs", Users],
            ] as const).map(([key, label, Icon]) => (
              <button
                key={key}
                onClick={() => setView(key)}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm transition-colors",
                  view === key ? "bg-[#1a5632] text-white font-medium" : "text-gray-500 hover:text-[#1a5632]"
                )}
              >
                <Icon className="h-3.5 w-3.5" />
                {label}
              </button>
            ))}
          </div>

          {/* ═══════════ CLASSEMENT VIEW ═══════════ */}
          {view === "classement" && (
            standings.length > 0 ? (
              <Card>
                <CardContent className="py-3">
                  <div className="flex items-baseline gap-2 mb-2">
                    <h2 className="text-sm font-semibold">Classement live — {active.name}</h2>
                    <span className="text-xs text-gray-400">Victoire : 2 pts · Défaite : 1 pt · Nul : 2 pts</span>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="text-left text-xs text-gray-400 border-b">
                          <th className="py-1.5 pr-2">#</th>
                          <th className="py-1.5 pr-2">Équipe</th>
                          <th className="py-1.5 px-2 text-center">J</th>
                          <th className="py-1.5 px-2 text-center">G</th>
                          <th className="py-1.5 px-2 text-center">P</th>
                          <th className="py-1.5 px-2 text-center">+</th>
                          <th className="py-1.5 px-2 text-center">-</th>
                          <th className="py-1.5 px-2 text-center">Diff</th>
                          <th className="py-1.5 px-2 text-center font-semibold text-[#1a5632]">Pts</th>
                          <th className="py-1.5 px-2 text-center">Forme</th>
                        </tr>
                      </thead>
                      <tbody>
                        {standings.map((row, i) => {
                          const f = formByTeam.get(row.team)
                          return (
                            <tr key={row.team} className={cn("border-b last:border-0", i === 0 && standings.length > 1 && "bg-emerald-50/50")}>
                              <td className="py-2 pr-2 font-semibold">{i + 1}</td>
                              <td className="py-2 pr-2 font-medium">
                                <span className="flex items-center gap-2">
                                  <ClubAvatar src={activeClubs.find((c) => c.name === row.team.replace(/\s*\(.*\)$/, ""))?.logoUrl} size={22} />
                                  {row.team}
                                </span>
                              </td>
                              <td className="py-2 px-2 text-center">{row.played}</td>
                              <td className="py-2 px-2 text-center">{row.won}</td>
                              <td className="py-2 px-2 text-center">{row.lost}</td>
                              <td className="py-2 px-2 text-center text-gray-500">{row.ptsFor}</td>
                              <td className="py-2 px-2 text-center text-gray-500">{row.ptsAgainst}</td>
                              <td className={cn("py-2 px-2 text-center", row.ptsFor - row.ptsAgainst > 0 ? "text-emerald-700" : "text-gray-400")}>
                                {row.ptsFor - row.ptsAgainst > 0 ? "+" : ""}{row.ptsFor - row.ptsAgainst}
                              </td>
                              <td className="py-2 px-2 text-center font-bold text-[#1a5632]">{row.points}</td>
                              <td className="py-2 px-2">
                                {f ? (
                                  <span className="inline-flex items-center gap-1" title={`Série : ${f.streak}`}>
                                    {f.last5.map((r, j) => (
                                      <span
                                        key={j}
                                        className={cn(
                                          "inline-flex h-4 w-4 items-center justify-center rounded-full text-[9px] font-bold text-white",
                                          r === "V" && "bg-[#1a5632]",
                                          r === "D" && "bg-red-500",
                                          r === "N" && "bg-gray-400",
                                        )}
                                      >
                                        {r}
                                      </span>
                                    ))}
                                    <span className="ml-1 hidden xl:inline text-[10px] text-gray-400">{f.streak}</span>
                                  </span>
                                ) : (
                                  <span className="text-gray-300 text-xs">—</span>
                                )}
                              </td>
                            </tr>
                          )
                        })}
                      </tbody>
                    </table>
                  </div>
                  {!regularSeasonComplete && (
                    <p className="mt-2 text-xs text-gray-400 italic">
                      Les qualifications aux phases finales seront attribuées à la fin de la saison régulière.
                      Égalité de points départagée par : confrontations directes → différence de points particulière → différence générale.
                    </p>
                  )}
                </CardContent>
              </Card>
            ) : (
              <p className="text-sm text-gray-400 italic py-8 text-center border border-dashed rounded-md">
                Aucun match joué pour le moment — le classement apparaîtra dès les premiers résultats.
              </p>
            )
          )}

          {/* ═══════════ STATS JOUEURS VIEW ═══════════ */}
          {view === "joueurs" && (
            <PlayerStatsView
              agg={filteredPlayerAgg}
              hasAny={playerAgg.length > 0}
              championnatName={active.name}
              clubs={activeClubs}
              clubFilter={playerClubFilter}
              onClubFilter={(v) => setPlayerClubFilter(v)}
            />
          )}

          {/* ═══════════ CALENDRIER VIEW ═══════════ */}
          {view === "calendrier" && (
            <>
              {/* Admin: add match */}
              {canEditAll && (
                <div>
                  {showAdd ? (
                    <Card>
                      <CardContent className="py-4">
                        <form onSubmit={addMatch} className="space-y-3">
                          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                            {/* N° auto */}
                            <div className="space-y-1">
                              <span className="text-xs font-medium text-gray-500">N°</span>
                              <div className="flex h-8 items-center gap-2 rounded-md border border-[#1a5632]/25 bg-[#1a5632]/5 px-2.5">
                                <Hash className="h-3.5 w-3.5 text-[#1a5632]/60 shrink-0" />
                                <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-[#1a5632] px-1.5 text-xs font-bold text-white tabular-nums">
                                  {nextNumero}
                                </span>
                                <span className="text-xs text-gray-500 truncate">Numéro attribué automatiquement</span>
                              </div>
                            </div>
                            {/* Phase */}
                            <div className="space-y-1">
                              <span className="text-xs font-medium text-gray-500">Phase</span>
                              <Select value={form.phase} onValueChange={(v) => setForm((p) => ({ ...p, phase: v, journee: "" }))}>
                                <SelectTrigger className={`${inputCls} w-full min-w-0`}><SelectValue placeholder="Choisir la phase" /></SelectTrigger>
                                <SelectContent>
                                  {phaseOptions.map((ph) => (
                                    <SelectItem key={ph} value={ph}>{ph}</SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            </div>
                            {/* Journée */}
                            <div className="space-y-1">
                              <span className="text-xs font-medium text-gray-500">{isPlayoffPhase ? "Match" : "Journée"}</span>
                              <Select value={form.journee} onValueChange={(v) => setForm((p) => ({ ...p, journee: v }))}>
                                <SelectTrigger className={`${inputCls} w-full min-w-0`}><SelectValue placeholder={isPlayoffPhase ? "Match 1 / 2 / 3…" : "Choisir la journée"} /></SelectTrigger>
                                <SelectContent className="max-h-64">
                                  {(isPlayoffPhase
                                    ? uniq([...matchJournees, "Match 1", "Match 2", "Match 3"])
                                    : uniq([...regularJournees, nextJournee])
                                  ).map((j) => (
                                    <SelectItem key={j} value={j}>
                                      {j}{j === nextJournee && !isPlayoffPhase ? " (suivante)" : ""}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            </div>
                            {/* Date */}
                            <div className="space-y-1">
                              <span className="text-xs font-medium text-gray-500">Date *</span>
                              <Input type="date" required value={form.date} onChange={(e) => setForm((p) => ({ ...p, date: e.target.value }))} className={inputCls} />
                            </div>
                            {/* Heure — time picker */}
                            <div className="space-y-1">
                              <span className="text-xs font-medium text-gray-500">Heure</span>
                              <Input type="time" value={form.time} onChange={(e) => setForm((p) => ({ ...p, time: e.target.value }))} className={inputCls} />
                            </div>
                            {/* Lieu */}
                            <div className="space-y-1">
                              <span className="text-xs font-medium text-gray-500">Lieu</span>
                              {form.lieu === "__new__" ? (
                                <div className="flex gap-1.5">
                                  <Input autoFocus value={form.lieuText} onChange={(e) => setForm((p) => ({ ...p, lieuText: e.target.value }))} placeholder="Nom du lieu" className={`${inputCls} min-w-0`} />
                                  <Button type="button" variant="ghost" size="icon" className="h-8 w-8 shrink-0" onClick={() => setForm((p) => ({ ...p, lieu: "", lieuText: "" }))} aria-label="Revenir à la liste">
                                    <X className="h-3.5 w-3.5" />
                                  </Button>
                                </div>
                              ) : (
                                <Select value={form.lieu} onValueChange={(v) => setForm((p) => ({ ...p, lieu: v }))}>
                                  <SelectTrigger className={`${inputCls} w-full min-w-0`}><SelectValue placeholder="Choisir le lieu" /></SelectTrigger>
                                  <SelectContent className="max-h-64">
                                    <SelectGroup>
                                      <SelectLabel>Villes du Gabon</SelectLabel>
                                      {villesGabon.map((v) => (
                                        <SelectItem key={v} value={v}>{v}</SelectItem>
                                      ))}
                                    </SelectGroup>
                                    {autresLieux.length > 0 && (
                                      <SelectGroup>
                                        <SelectLabel>Déjà utilisés</SelectLabel>
                                        {autresLieux.map((l) => (
                                          <SelectItem key={l} value={l}>{l}</SelectItem>
                                        ))}
                                      </SelectGroup>
                                    )}
                                    <SelectGroup>
                                      <SelectItem value="__new__">Autre lieu…</SelectItem>
                                    </SelectGroup>
                                  </SelectContent>
                                </Select>
                              )}
                            </div>
                          </div>

                          {/* Teams */}
                          <div className="rounded-md border bg-gray-50/60 p-3 space-y-2">
                            {isPlayoffPhase && (
                              <p className="text-xs text-violet-700 flex items-center gap-1.5">
                                <Trophy className="h-3.5 w-3.5" />
                                Phases finales : équipes à déterminer (résolues automatiquement d&apos;après le classement)
                              </p>
                            )}
                            {!isPlayoffPhase && activeClubs.length === 0 && (
                              <p className="text-xs text-amber-600">
                                Aucun club inscrit dans ce championnat — inscrivez des clubs sur la page Championnats.
                              </p>
                            )}
                            <div className="grid gap-3 sm:grid-cols-[1fr_auto_1fr] sm:items-end">
                              <div className="space-y-1">
                                <span className="text-xs font-medium text-gray-500">Équipe A *</span>
                                <Select value={form.teamA} onValueChange={(v) => setForm((p) => ({ ...p, teamA: v }))}>
                                  <SelectTrigger className={`${inputCls} w-full min-w-0`}><SelectValue placeholder="Choisir l'équipe" /></SelectTrigger>
                                  <SelectContent className="max-h-64">
                                    {isPlayoffPhase
                                      ? PLACEHOLDER_TEAMS.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)
                                      : activeClubs.map((c) => <SelectItem key={c.id} value={c.id}>{c.name} ({c.code})</SelectItem>)}
                                  </SelectContent>
                                </Select>
                              </div>
                              <span className="hidden sm:block pb-2 text-xs text-gray-300 font-semibold">VS</span>
                              <div className="space-y-1">
                                <span className="text-xs font-medium text-gray-500">Équipe B *</span>
                                <Select value={form.teamB} onValueChange={(v) => setForm((p) => ({ ...p, teamB: v }))}>
                                  <SelectTrigger className={`${inputCls} w-full min-w-0`}><SelectValue placeholder="Choisir l'équipe" /></SelectTrigger>
                                  <SelectContent className="max-h-64">
                                    {isPlayoffPhase
                                      ? PLACEHOLDER_TEAMS.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)
                                      : activeClubs.map((c) => <SelectItem key={c.id} value={c.id}>{c.name} ({c.code})</SelectItem>)}
                                  </SelectContent>
                                </Select>
                              </div>
                            </div>
                          </div>

                          <div className="flex justify-end gap-2">
                            <Button type="button" variant="outline" size="sm" className="h-8" onClick={resetMatchForm}>
                              Annuler
                            </Button>
                            <Button type="submit" size="sm" className="h-8 bg-[#1a5632] hover:bg-[#14522b]" disabled={saving || (!isPlayoffPhase && activeClubs.length === 0)}>
                              <Save className="h-3.5 w-3.5 mr-1" /> Ajouter le match
                            </Button>
                          </div>
                        </form>
                      </CardContent>
                    </Card>
                  ) : (
                    <Button variant="outline" size="sm" className="h-8 border-dashed" onClick={() => setShowAdd(true)}>
                      <CalendarPlus className="h-3.5 w-3.5 mr-1.5 text-[#1a5632]" />
                      Ajouter un match
                    </Button>
                  )}
                </div>
              )}

              {/* Matches grouped by phase → journée */}
              {phases.map(({ phase, days }) => (
                <Card key={phase}>
                  <CardContent className="py-4 space-y-2">
                    <h2 className="text-sm font-bold uppercase tracking-wide text-gray-500 border-b pb-2">{phase}</h2>
                    {days.map(([dayKey, dayMatches]) => (
                      <div key={dayKey}>
                        <h3 className="text-xs font-semibold text-[#1a5632] mt-2 mb-1">{dayKey}</h3>
                        {dayMatches.map((m) => {
                          const played = m.scoreA != null && m.scoreB != null
                          const aWon = played && m.scoreA! > m.scoreB!
                          const bWon = played && m.scoreB! > m.scoreA!
                          const draw = played && m.scoreA === m.scoreB
                          return (
                            <div key={m.id} className="flex items-center gap-2 rounded-md border border-gray-100 px-3 py-1.5 text-sm hover:bg-gray-50/60 transition-colors">
                              <span className="w-7 shrink-0 text-xs font-semibold text-gray-400 text-right">{m.numero ?? "—"}</span>
                              <span className="hidden sm:inline w-12 shrink-0 text-xs text-gray-500">{m.heure ?? ""}</span>

                              {/* Scoreboard: TEAM A ★   score – score   ★ TEAM B */}
                              <span className={cn("flex-1 min-w-0 truncate text-right flex items-center justify-end gap-1.5", played && aWon ? "font-bold text-[#1a5632]" : played && !draw ? "text-gray-400" : "font-medium")}>
                                <ClubAvatar src={logoForTeam(m.equipeA, m.clubAId)} size={24} />
                                <span className="truncate">{resolveTeam(m.equipeA)}</span>
                                {aWon && (
                                  <>
                                    <Star className="h-3.5 w-3.5 shrink-0 text-amber-400 fill-amber-400" aria-label="Vainqueur" />
                                    <Star className="h-2 w-2 shrink-0 text-amber-300 fill-amber-300 -ml-2 mt-2" aria-hidden />
                                  </>
                                )}
                              </span>
                              {editingId === m.id ? (
                                <>
                                  <Input type="number" value={editScores.a} onChange={(e) => setEditScores((p) => ({ ...p, a: e.target.value }))} className="h-7 w-14 text-center shrink-0" aria-label="Score équipe A" />
                                  <Input type="number" value={editScores.b} onChange={(e) => setEditScores((p) => ({ ...p, b: e.target.value }))} className="h-7 w-14 text-center shrink-0" aria-label="Score équipe B" />
                                </>
                              ) : (
                                <span className="shrink-0 min-w-[64px] text-center font-bold tabular-nums">
                                  {played ? (
                                    <>
                                      <span className={cn(aWon && "text-[#1a5632]", !draw && !aWon && "text-gray-400")}>{m.scoreA}</span>
                                      <span className="mx-1 text-gray-300">–</span>
                                      <span className={cn(bWon && "text-[#1a5632]", !draw && !bWon && "text-gray-400")}>{m.scoreB}</span>
                                    </>
                                  ) : (
                                    <span className="text-gray-300 font-normal">vs</span>
                                  )}
                                </span>
                              )}
                              <span className={cn("flex-1 min-w-0 truncate text-left flex items-center gap-1.5", played && bWon ? "font-bold text-[#1a5632]" : played && !draw ? "text-gray-400" : "font-medium")}>
                                {bWon && (
                                  <>
                                    <Star className="h-2 w-2 shrink-0 text-amber-300 fill-amber-300 -mr-2 mt-2" aria-hidden />
                                    <Star className="h-3.5 w-3.5 shrink-0 text-amber-400 fill-amber-400" aria-label="Vainqueur" />
                                  </>
                                )}
                                <span className="truncate">{resolveTeam(m.equipeB)}</span>
                                <ClubAvatar src={logoForTeam(m.equipeB, m.clubBId)} size={24} />
                              </span>

                              <span
                                className="hidden lg:flex shrink-0 max-w-[64px] flex-col items-start leading-tight"
                                title={m.lieu ?? undefined}
                              >
                                <MapPin className="h-2.5 w-2.5 text-gray-300" />
                                <span className="w-full truncate text-[10px] uppercase tracking-wide text-gray-400">{m.lieu ?? ""}</span>
                              </span>

                              {editingId === m.id ? (
                                <>
                                  <Button size="icon" variant="ghost" onClick={() => saveScore(m)} disabled={saving} aria-label="Enregistrer le score" className="shrink-0">
                                    <Save className="h-4 w-4 text-[#1a5632]" />
                                  </Button>
                                  <Button size="icon" variant="ghost" onClick={() => setEditingId(null)} aria-label="Annuler" className="shrink-0">
                                    <X className="h-4 w-4" />
                                  </Button>
                                </>
                              ) : (
                                <>
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    className="h-7 text-xs px-2 shrink-0"
                                    onClick={() => { setEditingId(m.id); setEditScores({ a: m.scoreA?.toString() ?? "", b: m.scoreB?.toString() ?? "" }) }}
                                  >
                                    <Pencil className="h-3 w-3 sm:mr-1" />
                                    <span className="hidden sm:inline">Score</span>
                                  </Button>
                                  {played && (
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      className={cn("h-7 text-xs px-2 shrink-0", m.stats && "border-[#1a5632] bg-[#1a5632]/5")}
                                      onClick={() => setStatsMatch(m)}
                                    >
                                      <BarChart3 className="h-3 w-3 sm:mr-1" />
                                      <span className="hidden sm:inline">Stats</span>
                                    </Button>
                                  )}
                                  {canEditAll && (
                                    <Button size="icon" variant="ghost" onClick={() => removeMatch(m)} aria-label="Supprimer le match" className="shrink-0">
                                      <Trash2 className="h-4 w-4 text-red-500" />
                                    </Button>
                                  )}
                                </>
                              )}
                            </div>
                          )
                        })}
                      </div>
                    ))}
                  </CardContent>
                </Card>
              ))}

              {matches.length === 0 && !showAdd && (
                <p className="text-sm text-gray-400 italic py-8 text-center border border-dashed rounded-md">
                  Aucun match pour ce championnat.
                </p>
              )}
            </>
          )}
        </>
      )}

      {/* Box score modal */}
      {statsMatch && (
        <StatsDialog key={statsMatch.id} match={statsMatch} roster={roster} onClose={() => setStatsMatch(null)} onSaved={() => router.refresh()} />
      )}
    </div>
  )
}

// ───────────────────────── Stats Joueurs view ─────────────────────────

type PlayerAgg = PlayerAggRow

function pct(made: number, att: number): string {
  return att > 0 ? ((made / att) * 100).toFixed(1) : "—"
}

const LEADER_BOARDS = [
  { title: "Marqueurs", metric: (a: PlayerAgg) => a.pts / a.games, color: "text-amber-600", ring: "ring-amber-100" },
  { title: "Rebondeurs", metric: (a: PlayerAgg) => a.reb / a.games, color: "text-sky-600", ring: "ring-sky-100" },
  { title: "Passeurs", metric: (a: PlayerAgg) => a.ast / a.games, color: "text-violet-600", ring: "ring-violet-100" },
] as const

function PlayerStatsView({
  agg,
  hasAny,
  championnatName,
  clubs,
  clubFilter,
  onClubFilter,
}: {
  agg: PlayerAgg[]
  hasAny: boolean
  championnatName: string
  clubs: ClubRow[]
  clubFilter: string
  onClubFilter: (v: string) => void
}) {
  if (!hasAny) {
    return (
      <p className="text-sm text-gray-400 italic py-8 text-center border border-dashed rounded-md">
        Aucune statistique joueur enregistrée pour le moment — ouvrez la feuille de match d&apos;un match joué, onglet « Joueurs ».
      </p>
    )
  }

  return (
    <div className="space-y-4">
      {/* Club filter */}
      <div className="flex items-center gap-2">
        <span className="text-xs font-semibold uppercase tracking-wide text-gray-400 shrink-0">Club</span>
        <Select value={clubFilter} onValueChange={onClubFilter}>
          <SelectTrigger className="h-8 w-[200px] text-sm min-w-0"><SelectValue placeholder="Tous" /></SelectTrigger>
          <SelectContent className="max-h-64">
            <SelectItem value="all">Tous les clubs</SelectItem>
            {clubs.map((c) => (
              <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <span className="text-xs text-gray-400">{agg.length} joueur{agg.length > 1 ? "s" : ""}</span>
      </div>

      {/* Leaderboards */}
      {agg.length >= 2 && (
        <div className="grid gap-3 sm:grid-cols-3">
          {LEADER_BOARDS.map(({ title, metric, color, ring }) => {
            const top = [...agg].sort((x, y) => metric(y) - metric(x)).slice(0, 5).filter((a) => metric(a) > 0)
            if (top.length === 0) return null
            return (
              <Card key={title} className={cn("ring-1", ring)}>
                <CardContent className="py-3">
                  <h3 className={cn("text-xs font-bold uppercase tracking-wide mb-2", color)}>{title} <span className="font-normal text-gray-400 normal-case">/match</span></h3>
                  <ol className="space-y-1">
                    {top.map((a, i) => (
                      <li key={a.playerId} className="flex items-baseline gap-1.5 text-sm">
                        <span className={cn("w-4 shrink-0 text-right text-xs font-bold", i === 0 ? color : "text-gray-300")}>{i + 1}</span>
                        <span className="min-w-0 flex-1 truncate font-medium" title={`${a.name} (${a.clubName})`}>{a.name}</span>
                        <span className="shrink-0 text-[10px] text-gray-400 truncate max-w-[80px] hidden md:inline">{a.clubName}</span>
                        <span className={cn("shrink-0 tabular-nums font-bold text-xs", i === 0 ? color : "text-gray-500")}>{metric(a).toFixed(1)}</span>
                      </li>
                    ))}
                  </ol>
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}

      {/* Full averages table */}
      <Card>
        <CardContent className="py-3">
          <h3 className="text-sm font-semibold mb-2">Moyennes — {championnatName}</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-gray-400 border-b">
                  <th className="py-1.5 pr-2">Joueur</th>
                  <th className="py-1.5 pr-2">Club</th>
                  <th className="py-1.5 px-1.5 text-center">MJ</th>
                  <th className="py-1.5 px-1.5 text-center">Min</th>
                  <th className="py-1.5 px-1.5 text-center font-semibold text-[#1a5632]">Pts</th>
                  <th className="py-1.5 px-1.5 text-center">Reb</th>
                  <th className="py-1.5 px-1.5 text-center">Pas</th>
                  <th className="py-1.5 px-1.5 text-center">Int</th>
                  <th className="py-1.5 px-1.5 text-center">Co</th>
                  <th className="py-1.5 px-1.5 text-center">BP</th>
                  <th className="py-1.5 px-1.5 text-center">F</th>
                  <th className="py-1.5 px-1.5 text-center">%T2</th>
                  <th className="py-1.5 px-1.5 text-center">%T3</th>
                  <th className="py-1.5 px-1.5 text-center">%LF</th>
                </tr>
              </thead>
              <tbody>
                {agg.map((a) => (
                  <tr key={a.playerId} className="border-b last:border-0 hover:bg-gray-50/60">
                    <td className="py-1.5 pr-2 font-medium whitespace-nowrap">
                      {a.name}
                      {a.position && <span className="ml-1 text-[10px] text-gray-400 uppercase">{a.position.slice(0, 2)}</span>}
                    </td>
                    <td className="py-1.5 pr-2 text-xs text-gray-500 whitespace-nowrap">
                      <span className="flex items-center gap-1.5 max-w-[150px]">
                        <ClubAvatar src={clubs.find((c) => c.name === a.clubName)?.logoUrl} size={16} />
                        <span className="truncate" title={a.clubName}>{a.clubName}</span>
                      </span>
                    </td>
                    <td className="py-1.5 px-1.5 text-center text-gray-500">{a.games}</td>
                    <td className="py-1.5 px-1.5 text-center tabular-nums">{(a.minutes / a.games).toFixed(1)}</td>
                    <td className="py-1.5 px-1.5 text-center font-bold text-[#1a5632] tabular-nums">{(a.pts / a.games).toFixed(1)}</td>
                    <td className="py-1.5 px-1.5 text-center tabular-nums">{(a.reb / a.games).toFixed(1)}</td>
                    <td className="py-1.5 px-1.5 text-center tabular-nums">{(a.ast / a.games).toFixed(1)}</td>
                    <td className="py-1.5 px-1.5 text-center tabular-nums">{(a.stl / a.games).toFixed(1)}</td>
                    <td className="py-1.5 px-1.5 text-center tabular-nums">{(a.blk / a.games).toFixed(1)}</td>
                    <td className="py-1.5 px-1.5 text-center tabular-nums text-gray-500">{(a.tov / a.games).toFixed(1)}</td>
                    <td className="py-1.5 px-1.5 text-center tabular-nums text-gray-500">{(a.fouls / a.games).toFixed(1)}</td>
                    <td className="py-1.5 px-1.5 text-center tabular-nums text-gray-600">{pct(a.twoMade, a.twoAtt)}</td>
                    <td className="py-1.5 px-1.5 text-center tabular-nums text-gray-600">{pct(a.threeMade, a.threeAtt)}</td>
                    <td className="py-1.5 px-1.5 text-center tabular-nums text-gray-600">{pct(a.ftMade, a.ftAtt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

// ───────────────────────── Box score (NBA-style) ─────────────────────────

const SHOOT_ROWS: Array<[base: string, label: string]> = [
  ["two", "Tirs à 2 points"],
  ["three", "Tirs à 3 points"],
  ["ft", "Lancers francs"],
]

const COUNT_ROWS: Array<[base: string, label: string]> = [
  ["orb", "Rebonds offensifs"],
  ["drb", "Rebonds défensifs"],
  ["ast", "Passes décisives"],
  ["stl", "Interceptions"],
  ["blk", "Contres"],
  ["tov", "Pertes de balle"],
  ["fouls", "Fautes personnelles"],
]

const QUARTER_KEYS = ["q1", "q2", "q3", "q4"] as const

function parsePair(v: string): { made: number | null; att: number | null } {
  const s = v.trim()
  if (!s) return { made: null, att: null }
  const m = s.match(/^(\d+)\s*[-/]\s*(\d+)$/)
  return m ? { made: Number(m[1]), att: Number(m[2]) } : { made: NaN, att: NaN }
}

function initStatsForm(s: MatchRow["stats"]): Record<string, string> {
  const init: Record<string, string> = {}
  for (const q of QUARTER_KEYS) {
    init[`${q}A`] = s?.[`${q}A` as keyof NonNullable<typeof s>]?.toString() ?? ""
    init[`${q}B`] = s?.[`${q}B` as keyof NonNullable<typeof s>]?.toString() ?? ""
  }
  for (const [base] of SHOOT_ROWS) {
    for (const side of ["A", "B"] as const) {
      const made = s?.[`${base}Made${side}` as keyof NonNullable<typeof s>]
      const att = s?.[`${base}Att${side}` as keyof NonNullable<typeof s>]
      init[`${base}${side}`] = made == null && att == null ? "" : `${made ?? 0}-${att ?? 0}`
    }
  }
  for (const [base] of COUNT_ROWS) {
    init[`${base}A`] = s?.[`${base}A` as keyof NonNullable<typeof s>]?.toString() ?? ""
    init[`${base}B`] = s?.[`${base}B` as keyof NonNullable<typeof s>]?.toString() ?? ""
  }
  return init
}

function StatsDialog({
  match,
  roster,
  onClose,
  onSaved,
}: {
  match: MatchRow
  roster: RosterPlayer[]
  onClose: () => void
  onSaved: () => void
}) {
  const { addToast } = useToast()
  const [form, setForm] = useState<Record<string, string>>(() => initStatsForm(match.stats))
  const [saving, setSaving] = useState(false)
  const [tab, setTab] = useState<"team" | "players">("team")

  const hasRealTeams = Boolean(match.clubAId && match.clubBId && match.clubAId !== match.clubBId)

  const played = match.scoreA != null && match.scoreB != null

  function qSum(side: "A" | "B"): number | null {
    const vals = QUARTER_KEYS.map((q) => form[`${q}${side}`]).filter((v) => v !== "")
    if (vals.length === 0) return null
    return vals.reduce((acc, v) => acc + (Number(v) || 0), 0)
  }

  function shootPoints(side: "A" | "B"): number | null {
    const pairs = SHOOT_ROWS.map(([base]) => parsePair(form[`${base}${side}`] ?? ""))
    if (pairs.every((p) => p.made == null)) return null
    const [two, three, ft] = pairs
    return (two.made ?? 0) * 2 + (three.made ?? 0) * 3 + (ft.made ?? 0)
  }

  async function save() {
    if (!match) return
    try {
      const payload: Record<string, number | null> = {}
      for (const q of QUARTER_KEYS) {
        payload[`${q}A`] = form[`${q}A`] === "" ? null : Number(form[`${q}A`])
        payload[`${q}B`] = form[`${q}B`] === "" ? null : Number(form[`${q}B`])
      }
      for (const [base] of SHOOT_ROWS) {
        for (const side of ["A", "B"] as const) {
          const p = parsePair(form[`${base}${side}`] ?? "")
          if (Number.isNaN(p.made)) throw new Error(`Format invalide pour « ${SHOOT_ROWS.find(([b]) => b === base)?.[1]} » équipe ${side} : utilisez marqués-tentés (ex : 8-15)`)
          if (p.made != null && p.att != null && p.made > p.att) throw new Error("Marqués ne peut pas dépasser tentés")
          payload[`${base}Made${side}`] = p.made
          payload[`${base}Att${side}`] = p.att
        }
      }
      for (const [base] of COUNT_ROWS) {
        payload[`${base}A`] = form[`${base}A`] === "" ? null : Number(form[`${base}A`])
        payload[`${base}B`] = form[`${base}B`] === "" ? null : Number(form[`${base}B`])
      }

      setSaving(true)
      const res = await fetch(`/api/admin/matches/${match.id}/stats`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })
      if (!res.ok) {
        const data = await res.json()
        throw new Error(data.error || "Erreur")
      }
      addToast("Feuille de match enregistrée", "success")
      onClose()
      onSaved()
    } catch (err: unknown) {
      addToast(err instanceof Error ? err.message : "Erreur lors de l'enregistrement", "error")
    } finally {
      setSaving(false)
    }
  }

  const inputCls = "h-7 w-14 text-center text-sm"
  const qSumA = qSum("A")
  const qSumB = qSum("B")
  const ptsA = shootPoints("A")
  const ptsB = shootPoints("B")

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className={tab === "players" ? "max-w-4xl" : "max-w-xl"}>
        <DialogHeader>
          <DialogTitle>
            Feuille de match — <span className="text-[#1a5632]">{match.equipeA}</span> vs <span className="text-[#1a5632]">{match.equipeB}</span>
          </DialogTitle>
          <DialogDescription>
            {fmtDate(match.date)}{match.heure ? ` · ${match.heure}` : ""}{match.lieu ? ` · ${match.lieu}` : ""}
            {played && ` · Score final ${match.scoreA} – ${match.scoreB}`}
          </DialogDescription>
        </DialogHeader>

        {/* Tabs: Équipe / Joueurs */}
        {hasRealTeams && (
          <div className="inline-flex self-start rounded-full border border-gray-200 bg-white p-0.5">
            {([
              ["team", "Équipe", BarChart3],
              ["players", "Joueurs", Users],
            ] as const).map(([key, label, Icon]) => (
              <button
                key={key}
                onClick={() => setTab(key)}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition-colors",
                  tab === key ? "bg-[#1a5632] text-white" : "text-gray-500 hover:text-[#1a5632]",
                )}
              >
                <Icon className="h-3 w-3" />
                {label}
              </button>
            ))}
          </div>
        )}
        {!hasRealTeams && (
          <p className="text-xs text-gray-400 italic -mt-1">
            Stats joueurs indisponibles : au moins une équipe est « à déterminer » (phase finale). Les lignes joueurs seront saisissables une fois les clubs qualifiés connus.
          </p>
        )}

        {hasRealTeams && tab === "players" ? (
          <PlayersTab key={match.id} match={match} roster={roster} onClose={onClose} onSaved={onSaved} />
        ) : (
          <>
        {/* Quarters */}
        <div>
          <h4 className="text-xs font-semibold uppercase tracking-wide text-gray-500 mb-1.5">Score par quart-temps</h4>
          <table className="w-full text-sm">
            <thead>
              <tr className="text-xs text-gray-400">
                <th />
                {QUARTER_KEYS.map((q) => <th key={q} className="font-medium py-1">{q.toUpperCase()}</th>)}
                <th className="font-semibold text-[#1a5632]">Total</th>
              </tr>
            </thead>
            <tbody>
              {(["A", "B"] as const).map((side) => (
                <tr key={side}>
                  <td className="pr-2 font-medium truncate max-w-[110px]" title={side === "A" ? match.equipeA : match.equipeB}>
                    {(side === "A" ? match.equipeA : match.equipeB).slice(0, 14)}
                  </td>
                  {QUARTER_KEYS.map((q) => (
                    <td key={q} className="py-0.5 text-center">
                      <Input
                        type="number"
                        value={form[`${q}${side}`] ?? ""}
                        onChange={(e) => setForm((p) => ({ ...p, [`${q}${side}`]: e.target.value }))}
                        className={inputCls}
                        aria-label={`${side === "A" ? match.equipeA : match.equipeB} ${q.toUpperCase()}`}
                      />
                    </td>
                  ))}
                  <td className="text-center font-bold tabular-nums">{(side === "A" ? qSumA : qSumB) ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {played && ((qSumA != null && qSumA !== match.scoreA) || (qSumB != null && qSumB !== match.scoreB)) && (
            <p className="mt-1 text-xs text-amber-600">⚠ La somme des quarts-temps ne correspond pas au score final ({match.scoreA} – {match.scoreB}).</p>
          )}
        </div>

        {/* Shooting */}
        <div>
          <h4 className="text-xs font-semibold uppercase tracking-wide text-gray-500 mb-1">Tirs <span className="normal-case font-normal">(marqués-tentés, ex : 8-15)</span></h4>
          <div className="flex items-center gap-2 mb-1">
            <span className="flex-1 min-w-0 truncate text-right text-xs font-bold text-[#1a5632]" title={match.equipeA}>{match.equipeA}</span>
            <span className="w-16 shrink-0" />
            <span className="flex-1 min-w-0 truncate text-left text-xs font-bold text-[#1a5632]" title={match.equipeB}>{match.equipeB}</span>
          </div>
          <div className="space-y-1.5">
            {SHOOT_ROWS.map(([base, label]) => (
              <div key={base} className="flex items-center gap-2">
                <Input value={form[`${base}A`] ?? ""} onChange={(e) => setForm((p) => ({ ...p, [`${base}A`]: e.target.value }))} placeholder="0-0" className={cn(inputCls, "w-16")} aria-label={`${label} équipe A`} />
                <span className="flex-1 text-center text-xs font-medium text-gray-600">{label}</span>
                <Input value={form[`${base}B`] ?? ""} onChange={(e) => setForm((p) => ({ ...p, [`${base}B`]: e.target.value }))} placeholder="0-0" className={cn(inputCls, "w-16")} aria-label={`${label} équipe B`} />
              </div>
            ))}
            {played && (ptsA != null || ptsB != null) && (
              <p className={cn(
                "text-xs",
                ((ptsA != null && ptsA !== match.scoreA) || (ptsB != null && ptsB !== match.scoreB))
                  ? "text-amber-600"
                  : "text-emerald-700"
              )}>
                {ptsA != null && `Points calculés : ${match.equipeA.slice(0, 12)} ${ptsA}`}
                {ptsA != null && ptsB != null && " — "}
                {ptsB != null && `${match.equipeB.slice(0, 12)} ${ptsB}`}
                {((ptsA != null && ptsA !== match.scoreA) || (ptsB != null && ptsB !== match.scoreB)) && ` ≠ score final (${match.scoreA} – ${match.scoreB})`}
              </p>
            )}
          </div>
        </div>

        {/* Counting stats */}
        <div>
          <h4 className="text-xs font-semibold uppercase tracking-wide text-gray-500 mb-1">Statistiques</h4>
          <div className="flex items-center gap-2 mb-1">
            <span className="flex-1 min-w-0 truncate text-right text-xs font-bold text-[#1a5632]" title={match.equipeA}>{match.equipeA}</span>
            <span className="w-14 shrink-0" />
            <span className="flex-1 min-w-0 truncate text-left text-xs font-bold text-[#1a5632]" title={match.equipeB}>{match.equipeB}</span>
          </div>
          <div className="space-y-1.5">
            {COUNT_ROWS.map(([base, label]) => (
              <div key={base} className="flex items-center gap-2">
                <Input type="number" min={0} value={form[`${base}A`] ?? ""} onChange={(e) => setForm((p) => ({ ...p, [`${base}A`]: e.target.value }))} className={inputCls} aria-label={`${label} équipe A`} />
                <span className="flex-1 text-center text-xs font-medium text-gray-600">{label}</span>
                <Input type="number" min={0} value={form[`${base}B`] ?? ""} onChange={(e) => setForm((p) => ({ ...p, [`${base}B`]: e.target.value }))} className={inputCls} aria-label={`${label} équipe B`} />
              </div>
            ))}
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" size="sm" className="h-8" onClick={onClose}>Annuler</Button>
          <Button size="sm" className="h-8 bg-[#1a5632] hover:bg-[#14522b]" onClick={save} disabled={saving}>
            <Save className="h-3.5 w-3.5 mr-1" /> Enregistrer
          </Button>
        </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}

// ───────────────────────── Per-player stat lines ─────────────────────────

interface PlayerLineForm {
  key: string
  playerId: string
  side: "A" | "B"
  minutes: string
  two: string; three: string; ft: string // marqués-tentés
  orb: string; drb: string
  ast: string; stl: string; blk: string; tov: string; fouls: string
  _fallbackName?: string // set when the saved player is no longer in the licensed roster
}

const PLAYER_COUNT_FIELDS = [
  ["orb", "RO"], ["drb", "RD"], ["ast", "PD"], ["stl", "INT"], ["blk", "CO"], ["tov", "BP"], ["fouls", "F"],
] as const

function linePts(l: PlayerLineForm): number | null {
  const t2 = parsePair(l.two)
  const t3 = parsePair(l.three)
  const lf = parsePair(l.ft)
  if ([t2.made, t3.made, lf.made].every((v) => v == null)) return null
  return 2 * (t2.made ?? 0) + 3 * (t3.made ?? 0) + (lf.made ?? 0)
}

function PlayersTab({
  match,
  roster,
  onClose,
  onSaved,
}: {
  match: MatchRow
  roster: RosterPlayer[]
  onClose: () => void
  onSaved: () => void
}) {
  const { addToast } = useToast()

  // Full rosters pre-laid out as rows (scoresheet style), saved stats pre-filled.
  // Players sorted by position (Meneur → Pivot) then name; unknown positions last.
  const posIdx = (p: string | null | undefined) => {
    const order = ["meneur", "arrière", "arriere", "ailier", "ailier-fort", "ailier fort", "pivot"]
    const i = order.indexOf((p ?? "").toLowerCase().trim())
    return i === -1 ? order.length : i
  }
  const sortRoster = (a: RosterPlayer, b: RosterPlayer) =>
    posIdx(a.position) - posIdx(b.position) || a.lastName.localeCompare(b.lastName)

  const [lines, setLines] = useState<PlayerLineForm[]>(() => {
    const savedByPlayer = new Map((match.playerStats ?? []).map((l) => [l.playerId, l]))
    const mk = (
      key: string,
      playerId: string,
      side: "A" | "B",
      saved?: PlayerStatLine,
      fallbackName?: string,
    ): PlayerLineForm & { _fallbackName?: string } => ({
      key,
      playerId,
      side,
      minutes: saved?.minutes?.toString() ?? "",
      two: saved && saved.twoMade == null && saved.twoAtt == null ? "" : `${saved?.twoMade ?? 0}-${saved?.twoAtt ?? 0}`,
      three: saved && saved.threeMade == null && saved.threeAtt == null ? "" : `${saved?.threeMade ?? 0}-${saved?.threeAtt ?? 0}`,
      ft: saved && saved.ftMade == null && saved.ftAtt == null ? "" : `${saved?.ftMade ?? 0}-${saved?.ftAtt ?? 0}`,
      orb: saved?.orb?.toString() ?? "",
      drb: saved?.drb?.toString() ?? "",
      ast: saved?.ast?.toString() ?? "",
      stl: saved?.stl?.toString() ?? "",
      blk: saved?.blk?.toString() ?? "",
      tov: saved?.tov?.toString() ?? "",
      fouls: saved?.fouls?.toString() ?? "",
      _fallbackName: fallbackName,
    })

    const out: Array<PlayerLineForm & { _fallbackName?: string }> = []
    for (const side of ["A", "B"] as const) {
      const clubId = side === "A" ? match.clubAId : match.clubBId
      roster
        .filter((r) => r.clubId === clubId)
        .sort(sortRoster)
        .forEach((r, i) => {
          out.push(mk(`${r.id}-${side}-${i}`, r.id, side, savedByPlayer.get(r.id)))
          savedByPlayer.delete(r.id)
        })
    }
    // Saved lines for players no longer in the licensed roster — keep them editable
    let j = 0
    for (const [, l] of savedByPlayer) {
      out.push(
        mk(
          `${l.playerId}-orphan-${j++}`,
          l.playerId,
          l.player.clubId && l.player.clubId === match.clubAId ? "A" : "B",
          l,
          `${l.player.firstName} ${l.player.lastName}`,
        ),
      )
    }
    return out
  })
  const [saving, setSaving] = useState(false)

  const update = (key: string, patch: Partial<PlayerLineForm>) =>
    setLines((p) => p.map((l) => (l.key === key ? { ...l, ...patch } : l)))

  const addedIds = new Set(lines.map((l) => l.playerId))
  const availableFor = (side: "A" | "B") =>
    roster.filter((r) => (side === "A" ? r.clubId === match.clubAId : r.clubId === match.clubBId) && !addedIds.has(r.id))

  function addPlayer(side: "A" | "B", playerId: string) {
    if (!playerId) return
    const rp = roster.find((r) => r.id === playerId)
    if (!rp) return
    setLines((p) => [
      ...p,
      {
        key: `${playerId}-new-${p.length}`,
        playerId,
        side,
        minutes: "", two: "", three: "", ft: "",
        orb: "", drb: "", ast: "", stl: "", blk: "", tov: "", fouls: "",
      },
    ])
  }

  async function saveLines() {
    const payloadLines: Record<string, unknown>[] = []
    try {
      for (const l of lines) {
        const pairs = [
          ["two", l.two] as const,
          ["three", l.three] as const,
          ["ft", l.ft] as const,
        ]
        const parsed: Record<string, number | null> = {}
        for (const [base, raw] of pairs) {
          const p = parsePair(raw)
          if (Number.isNaN(p.made)) throw new Error(`Format invalide (${base}) : utilisez marqués-tentés (ex : 4-7)`)
          if (p.made != null && p.att != null && p.made > p.att) throw new Error("Marqués ne peut pas dépasser tentés")
          parsed[`${base}Made`] = p.made
          parsed[`${base}Att`] = p.att
        }
        payloadLines.push({
          playerId: l.playerId,
          minutes: l.minutes === "" ? null : Number(l.minutes),
          ...parsed,
          orb: l.orb === "" ? null : Number(l.orb),
          drb: l.drb === "" ? null : Number(l.drb),
          ast: l.ast === "" ? null : Number(l.ast),
          stl: l.stl === "" ? null : Number(l.stl),
          blk: l.blk === "" ? null : Number(l.blk),
          tov: l.tov === "" ? null : Number(l.tov),
          fouls: l.fouls === "" ? null : Number(l.fouls),
        })
      }
    } catch (err: unknown) {
      addToast(err instanceof Error ? err.message : "Erreur de saisie", "error")
      return
    }

    setSaving(true)
    try {
      const res = await fetch(`/api/admin/matches/${match.id}/player-stats`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lines: payloadLines }),
      })
      if (!res.ok) {
        const data = await res.json()
        throw new Error(data.error || "Erreur")
      }
      addToast(`${payloadLines.length} ligne${payloadLines.length > 1 ? "s" : ""} joueur${payloadLines.length > 1 ? "s" : ""} enregistrée${payloadLines.length > 1 ? "s" : ""}`, "success")
      onClose()
      onSaved()
    } catch (err: unknown) {
      addToast(err instanceof Error ? err.message : "Erreur lors de l'enregistrement", "error")
    } finally {
      setSaving(false)
    }
  }

  const cellCls = "h-7 px-1 text-center text-sm"

  return (
    <>
      {(["A", "B"] as const).map((side) => {
        const clubName = side === "A" ? match.equipeA : match.equipeB
        const sideLines = lines.filter((l) => l.side === side)
        const totalPts = sideLines.reduce((acc, l) => acc + (linePts(l) ?? 0), 0)
        const avail = availableFor(side)
        return (
          <div key={side} className="space-y-1">
            <div className="flex items-center justify-between gap-2 border-b pb-1">
              <h4 className={cn("text-xs font-bold uppercase tracking-wide truncate", side === "A" ? "text-sky-700" : "text-violet-700")} title={clubName}>
                {clubName}
              </h4>
              <div className="flex items-center gap-1.5 shrink-0">
                {totalPts > 0 && (
                  <span className="text-xs font-semibold text-gray-500 tabular-nums">Σ {totalPts} pts</span>
                )}
                <Select value="" onValueChange={(id) => addPlayer(side, id)}>
                  <SelectTrigger className="h-6 w-[170px] text-xs"><SelectValue placeholder="+ Remettre un joueur" /></SelectTrigger>
                  <SelectContent className="max-h-64">
                    {avail.length === 0 && (
                      <div className="px-3 py-2 text-xs text-gray-400">
                        {roster.some((r) => (side === "A" ? r.clubId === match.clubAId : r.clubId === match.clubBId))
                          ? "Toute l'équipe est déjà affichée"
                          : "Aucun joueur licencié pour ce club"}
                      </div>
                    )}
                    {avail.map((r) => (
                      <SelectItem key={r.id} value={r.id}>
                        {r.firstName} {r.lastName}{r.position ? ` — ${r.position}` : ""}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {sideLines.length > 0 && (
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-[10px] uppercase text-gray-400">
                    <th className="text-left font-medium pr-1">Joueur</th>
                    <th className="font-medium px-0.5">Min</th>
                    <th className="font-medium px-0.5">T2</th>
                    <th className="font-medium px-0.5">T3</th>
                    <th className="font-medium px-0.5">LF</th>
                    {PLAYER_COUNT_FIELDS.map(([, lbl]) => (
                      <th key={lbl} className="font-medium px-0.5">{lbl}</th>
                    ))}
                    <th className="font-medium px-0.5 text-[#1a5632]">Pts</th>
                    <th className="w-5" />
                  </tr>
                </thead>
                <tbody>
                  {sideLines.map((l) => {
                    const rp = roster.find((r) => r.id === l.playerId)
                    const pts = linePts(l)
                    return (
                      <tr key={l.key} className="hover:bg-gray-50/60">
                        <td className="py-0.5 pr-1 max-w-[130px]">
                          <span className="block truncate font-medium" title={`${rp?.firstName ?? ""} ${rp?.lastName ?? l._fallbackName ?? "?"}`}>
                            {rp ? `${rp.firstName.charAt(0)}. ${rp.lastName}` : (l._fallbackName ?? "Joueur")}
                          </span>
                        </td>
                        <td className="py-0.5 px-0.5">
                          <Input type="number" min={0} value={l.minutes} onChange={(e) => update(l.key, { minutes: e.target.value })} className={cellCls} aria-label={`Minutes ${rp?.lastName ?? ""}`} />
                        </td>
                        {(["two", "three", "ft"] as const).map((base) => (
                          <td key={base} className="py-0.5 px-0.5">
                            <Input value={l[base]} onChange={(e) => update(l.key, { [base]: e.target.value })} placeholder="0-0" className={cn(cellCls, "w-12")} aria-label={`${base} ${rp?.lastName ?? ""}`} />
                          </td>
                        ))}
                        {PLAYER_COUNT_FIELDS.map(([field]) => (
                          <td key={field} className="py-0.5 px-0.5">
                            <Input type="number" min={0} value={l[field]} onChange={(e) => update(l.key, { [field]: e.target.value })} className={cellCls} aria-label={`${field} ${rp?.lastName ?? ""}`} />
                          </td>
                        ))}
                        <td className="py-0.5 px-0.5 text-center font-bold text-xs text-[#1a5632] tabular-nums">{pts ?? "—"}</td>
                        <td className="py-0.5">
                          <Button size="icon" variant="ghost" className="h-6 w-6" onClick={() => setLines((p) => p.filter((x) => x.key !== l.key))} aria-label="Retirer le joueur">
                            <X className="h-3 w-3 text-red-400" />
                          </Button>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            )}
            {sideLines.length === 0 && (
              <p className="text-xs text-gray-300 italic py-1">
                {roster.some((r) => (side === "A" ? r.clubId === match.clubAId : r.clubId === match.clubBId))
                  ? "Tous les joueurs ont été retirés de la feuille."
                  : "Aucun joueur licencié pour ce club — licencez des joueurs pour les voir ici."}
              </p>
            )}
          </div>
        )
      })}

      <DialogFooter>
        <Button variant="outline" size="sm" className="h-8" onClick={onClose}>Annuler</Button>
        <Button size="sm" className="h-8 bg-[#1a5632] hover:bg-[#14522b]" onClick={saveLines} disabled={saving}>
          <Save className="h-3.5 w-3.5 mr-1" /> Enregistrer les lignes
        </Button>
      </DialogFooter>
    </>
  )
}
