import { prisma } from "@/lib/prisma"
import { auth } from "@/lib/auth"
import { redirect } from "next/navigation"
import { UsersClient } from "./users-client"

export const dynamic = 'force-dynamic'

export default async function SuperAdminUsersPage() {
  const session = await auth()
  if (session?.user?.role !== "super_admin") redirect("/dashboard")

  const [users, provinces, clubs, ligues, federations] = await Promise.all([
    prisma.user.findMany({
      include: {
        province: true,
        club: true,
        ligue: true,
        federation: true,
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.province.findMany({ orderBy: { name: "asc" } }),
    prisma.club.findMany({ orderBy: { name: "asc" } }),
    prisma.ligue.findMany({ orderBy: { name: "asc" } }),
    prisma.federation.findMany({ orderBy: { name: "asc" } }),
  ])

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#4f46e5]">Super Admin - Utilisateurs</h1>
        <p className="text-gray-500">Gestion des comptes utilisateurs</p>
      </div>

      <UsersClient
        users={users}
        provinces={provinces}
        clubs={clubs}
        ligues={ligues}
        federations={federations}
      />
    </div>
  )
}
