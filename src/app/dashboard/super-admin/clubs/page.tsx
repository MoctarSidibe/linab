import { prisma } from "@/lib/prisma"
import { auth } from "@/lib/auth"
import { redirect } from "next/navigation"
import { ClubsClient } from "./clubs-client"

export const dynamic = 'force-dynamic'

export default async function SuperAdminClubsPage() {
  const session = await auth()
  if (session?.user?.role !== "admin_technique") redirect("/dashboard")

  const [clubs, provinces, users] = await Promise.all([
    prisma.club.findMany({
      include: {
        province: { include: { ligue: true } },
        president: { select: { id: true, name: true, role: true } },
        coach: { select: { id: true, name: true, role: true } },
        championnat: true,
        _count: { select: { players: true, users: true } },
      },
      orderBy: { name: "asc" },
    }),
    prisma.province.findMany({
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
        <h1 className="text-2xl font-bold text-[#4f46e5]">Super Admin - Clubs</h1>
        <p className="text-gray-500">Gestion des clubs</p>
      </div>

      <ClubsClient clubs={clubs} provinces={provinces} users={users} />
    </div>
  )
}