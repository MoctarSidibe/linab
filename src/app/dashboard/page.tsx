import { auth } from "@/lib/auth"
import { redirect } from "next/navigation"

export const dynamic = 'force-dynamic'

export default async function DashboardRoot() {
  const session = await auth()

  if (!session?.user) redirect("/login")

  const role = session.user.role
  const routes: Record<string, string> = {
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

  redirect(routes[role] || "/login")
}
