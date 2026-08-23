import { prisma } from "@/lib/prisma"
import { auth } from "@/lib/auth"
import { redirect } from "next/navigation"
import { ChampionnatsClient } from "./championnats-client"

export const dynamic = 'force-dynamic'

export default async function SuperAdminChampionnatsPage() {
  const session = await auth()
  if (session?.user?.role !== "admin_technique") redirect("/dashboard")

  const [championnats, clubs, saisons] = await Promise.all([
    prisma.championnat.findMany({
      include: {
        saison: true,
        _count: { select: { clubs: true } },
        clubs: {
          select: {
            id: true,
            name: true,
            code: true,
            province: { select: { name: true } },
          },
          orderBy: { name: "asc" },
        },
      },
      orderBy: [{ gender: "asc" }, { name: "asc" }],
    }),
    prisma.club.findMany({
      select: {
        id: true,
        name: true,
        code: true,
        championnatId: true,
        province: { select: { name: true } },
      },
      orderBy: { name: "asc" },
    }),
    prisma.saison.findMany({ orderBy: { label: "desc" } }),
  ])

  const activeSaisonId = saisons.find((s) => s.active)?.id ?? saisons[0]?.id ?? null

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#4f46e5]">Super Admin - Championnats</h1>
        <p className="text-gray-500">Gestion des championnats et inscriptions des clubs</p>
      </div>

      <ChampionnatsClient championnats={championnats} clubs={clubs} saisons={saisons} activeSaisonId={activeSaisonId} />
    </div>
  )
}
