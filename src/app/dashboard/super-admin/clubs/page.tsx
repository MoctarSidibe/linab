import { prisma } from "@/lib/prisma"
import { auth } from "@/lib/auth"
import { redirect } from "next/navigation"
import { ClubsClient } from "./clubs-client"
import { Shield } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

export const dynamic = 'force-dynamic'

export default async function SuperAdminClubsPage() {
  const session = await auth()
  if (session?.user?.role !== "super_admin") redirect("/dashboard")

  const [clubs, provinces] = await Promise.all([
    prisma.club.findMany({
      include: {
        province: true,
        _count: { select: { players: true, users: true } },
      },
      orderBy: { name: "asc" },
    }),
    prisma.province.findMany({
      orderBy: { name: "asc" },
    }),
  ])

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#4f46e5]">Super Admin - Clubs</h1>
        <p className="text-gray-500">Gestion des clubs</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {clubs.map((club) => (
          <Card key={club.id} className="hover:shadow-md transition-shadow">
            <CardHeader className="flex flex-row items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-indigo-100 flex items-center justify-center">
                <Shield className="h-5 w-5 text-[#4f46e5]" />
              </div>
              <div>
                <CardTitle className="text-base">{club.name}</CardTitle>
                <p className="text-xs text-gray-400">Code: {club.code}</p>
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-sm text-gray-600">
                {club.province.name} &mdash; {club._count.users} admin(s), {club._count.players} joueur(s)
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <ClubsClient provinces={provinces} />
    </div>
  )
}
