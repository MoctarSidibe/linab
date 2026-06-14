import { prisma } from "@/lib/prisma"
import { auth } from "@/lib/auth"
import { redirect } from "next/navigation"
import { ProvincesClient } from "./provinces-client"
import { Building2 } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

export const dynamic = 'force-dynamic'

export default async function SuperAdminProvincesPage() {
  const session = await auth()
  if (session?.user?.role !== "super_admin") redirect("/dashboard")

  const [provinces, ligues] = await Promise.all([
    prisma.province.findMany({
      include: {
        _count: { select: { clubs: true } },
        ligue: { include: { federation: true } },
      },
      orderBy: { name: "asc" },
    }),
    prisma.ligue.findMany({
      include: { federation: true },
      orderBy: { name: "asc" },
    }),
  ])

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#4f46e5]">Super Admin - Provinces</h1>
        <p className="text-gray-500">Gestion des provinces</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {provinces.map((province) => {
          const totalPlayers = province._count.clubs
          return (
            <Card key={province.id} className="hover:shadow-md transition-shadow">
              <CardHeader className="flex flex-row items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-indigo-100 flex items-center justify-center">
                  <Building2 className="h-5 w-5 text-[#4f46e5]" />
                </div>
                <div>
                  <CardTitle className="text-base">{province.name}</CardTitle>
                  <p className="text-xs text-gray-400">Code: {province.code}</p>
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-sm text-gray-600">
                  {province.ligue.name} — {totalPlayers} club(s)
                </div>
              </CardContent>
            </Card>
          )
        })}
      </div>

      <ProvincesClient ligues={ligues} />
    </div>
  )
}
