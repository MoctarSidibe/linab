import { prisma } from "@/lib/prisma"
import { auth } from "@/lib/auth"
import { redirect } from "next/navigation"
import { ProvincesClient } from "./provinces-client"

export const dynamic = 'force-dynamic'

export default async function SuperAdminProvincesPage() {
  const session = await auth()
  if (session?.user?.role !== "admin_technique") redirect("/dashboard")

  const [provinces, ligues, users] = await Promise.all([
    prisma.province.findMany({
      include: {
        _count: { select: { clubs: true, users: true } },
        ligue: { include: { federation: true } },
        president: { select: { id: true, name: true, role: true } },
      },
      orderBy: { gCode: "asc" },
    }),
    prisma.ligue.findMany({
      include: { federation: true },
      orderBy: { name: "asc" },
    }),
    prisma.user.findMany({
      select: { id: true, name: true, role: true },
      orderBy: { name: "asc" },
    }),
  ])

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#4f46e5]">Super Admin - Ligues Provinciales</h1>
        <p className="text-gray-500">Gestion des ligues provinciales</p>
      </div>

      <ProvincesClient provinces={provinces} ligues={ligues} users={users} />
    </div>
  )
}
