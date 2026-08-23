import { auth } from "@/lib/auth"
import { redirect } from "next/navigation"
import { prisma } from "@/lib/prisma"
import { Sidebar } from "@/components/sidebar"

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const session = await auth()

  if (!session?.user) {
    redirect("/login")
  }

  const role = session.user.role as string
  const name = session.user.name as string

  const dashboardMap: Record<string, string> = {
    admin_technique: "/dashboard/linab",
    secretaire_general: "/dashboard/secretaire",
    president_linab: "/dashboard/directeur",
    vice_president: "/dashboard/directeur",
    secretaire_general_adjoint: "/dashboard/secretaire",
    treasurer: "/dashboard/treasurer",
    treasurer_adjoint: "/dashboard/treasurer",
    province_admin: "/dashboard/province",
    club_admin: "/dashboard/club",
    communication: "/dashboard/communication",
  }

  // Fetch entity logo and ligue title based on role
  let entityLogo: string | null = null
  let ligueTitle = "LINAB"
  try {
    if (role === "club_admin" && session.user.clubId) {
      const club = await prisma.club.findUnique({ where: { id: session.user.clubId }, select: { logoUrl: true } })
      entityLogo = club?.logoUrl ?? null
    } else if (role === "province_admin" && session.user.provinceId) {
      const province = await prisma.province.findUnique({ where: { id: session.user.provinceId }, select: { logoUrl: true, ligue: true } })
      entityLogo = province?.logoUrl ?? null
      if (province?.ligue?.name) ligueTitle = province.ligue.name
    } else if (session.user.ligueId) {
      const ligue = await prisma.ligue.findUnique({ where: { id: session.user.ligueId }, select: { name: true, logoUrl: true } })
      entityLogo = ligue?.logoUrl ?? null
      if (ligue?.name) ligueTitle = ligue.name
    }
  } catch {
    // fallback to LINAB logo and title
  }

  return (
    <div className="flex h-dvh overflow-hidden">
      <Sidebar role={role} userName={name} entityLogo={entityLogo} ligueTitle={ligueTitle} />
      <main className="flex-1 overflow-y-auto p-4 sm:p-6 pt-[72px] lg:pt-6 bg-[#f8f6f0]">{children}</main>
    </div>
  )
}