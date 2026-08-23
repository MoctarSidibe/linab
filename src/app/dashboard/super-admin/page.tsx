import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Building2, Shield, Users, Globe } from "lucide-react"
import { RecentActivity } from "@/components/recent-activity"
import Link from "next/link"

export const dynamic = 'force-dynamic'

export default async function SuperAdminDashboard() {
  const session = await auth()

  const [clubCount, provinceCount, playerCount, userCount] = await Promise.all([
    prisma.club.count(),
    prisma.province.count(),
    prisma.player.count(),
    prisma.user.count(),
  ])

  const links = [
    { label: "Gérer les Ligues Provinciales", href: "/dashboard/super-admin/provinces", icon: Building2, color: "bg-purple-100", textColor: "text-purple-600" },
    { label: "Gérer les Clubs", href: "/dashboard/super-admin/clubs", icon: Shield, color: "bg-blue-100", textColor: "text-blue-600" },
    { label: "Gérer les Utilisateurs", href: "/dashboard/super-admin/users", icon: Users, color: "bg-indigo-100", textColor: "text-indigo-600" },
  ]

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#4f46e5]">Super Admin</h1>
        <p className="text-gray-500">Bienvenue, {session?.user?.name}</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-gray-500">Ligues Provinciales</CardTitle>
            <Building2 className="h-4 w-4 text-[#4f46e5]" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-[#4f46e5]">{provinceCount}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-gray-500">Clubs</CardTitle>
            <Shield className="h-4 w-4 text-[#4f46e5]" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-[#4f46e5]">{clubCount}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-gray-500">Joueurs</CardTitle>
            <Users className="h-4 w-4 text-[#4f46e5]" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-[#4f46e5]">{playerCount}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-gray-500">Utilisateurs</CardTitle>
            <Globe className="h-4 w-4 text-[#4f46e5]" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-[#4f46e5]">{userCount}</div>
          </CardContent>
        </Card>
      </div>

      <h2 className="text-lg font-semibold text-gray-700">Accès rapides</h2>
      <div className="grid gap-4 md:grid-cols-3">
        {links.map((link) => {
          const Icon = link.icon
          return (
            <Link key={link.href} href={link.href}>
              <Card className="hover:shadow-md transition-shadow cursor-pointer">
                <CardHeader className="flex flex-row items-center gap-3">
                  <div className={`w-10 h-10 rounded-full ${link.color} flex items-center justify-center`}>
                    <Icon className={`h-5 w-5 ${link.textColor}`} />
                  </div>
                  <CardTitle className="text-base">{link.label}</CardTitle>
                </CardHeader>
              </Card>
            </Link>
          )
        })}
      </div>

      <RecentActivity />
    </div>
  )
}
