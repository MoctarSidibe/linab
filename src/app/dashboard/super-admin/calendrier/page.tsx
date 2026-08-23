import { auth } from "@/lib/auth"
import { redirect } from "next/navigation"
import { prisma } from "@/lib/prisma"
import { can } from "@/lib/permissions"
import { CalendrierClient } from "./calendrier-client"

export default async function SuperAdminCalendrierPage({
  searchParams,
}: {
  searchParams: Promise<{ saison?: string }>
}) {
  const session = await auth()
  if (!(await can(session?.user, "calendar.view"))) {
    redirect("/dashboard")
  }

  const fullManage =
    (await can(session?.user, "calendar.manage")) &&
    (await can(session?.user, "scores.edit")) &&
    (await can(session?.user, "stats.edit"))

  const { saison: saisonParam } = await searchParams

  const saisons = await prisma.saison.findMany({ orderBy: { label: "desc" } })
  const activeSaisonId =
    (saisonParam && saisons.find((s) => s.id === saisonParam)?.id) ||
    saisons.find((s) => s.active)?.id ||
    saisons[0]?.id ||
    null

  const [championnats, clubs] = await Promise.all([
    prisma.championnat.findMany({
      where: activeSaisonId ? { saisonId: activeSaisonId } : undefined,
      orderBy: [{ gender: "asc" }, { name: "asc" }],
      include: {
        matches: {
          orderBy: [{ date: "asc" }, { numero: "asc" }],
          include: {
            stats: true,
            playerStats: {
              include: { player: { select: { id: true, firstName: true, lastName: true, clubId: true } } },
            },
          },
        },
        _count: { select: { matches: true } },
      },
    }),
    prisma.club.findMany({
      where: { championnat: activeSaisonId ? { saisonId: activeSaisonId } : undefined },
      select: { id: true, name: true, code: true, championnatId: true, logoUrl: true },
      orderBy: { name: "asc" },
    }),
  ])

  // Licensed players of the displayed clubs — the selectable match sheet
  const roster = await prisma.player.findMany({
    where: {
      status: "licensed",
      clubId: { in: clubs.map((c) => c.id) },
    },
    select: { id: true, firstName: true, lastName: true, position: true, clubId: true },
    orderBy: [{ lastName: "asc" }, { firstName: "asc" }],
  })

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#4f46e5]">Super Admin - Calendrier</h1>
        <p className="text-gray-500">Calendrier des compétitions et saisie des résultats</p>
      </div>

      <CalendrierClient
        saisons={saisons}
        activeSaisonId={activeSaisonId}
        canEditAll={fullManage}
        championnats={championnats}
        clubs={clubs}
        roster={roster}
      />
    </div>
  )
}
