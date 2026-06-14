import { auth } from "@/lib/auth"
import { redirect } from "next/navigation"

export const dynamic = 'force-dynamic'

export default async function DashboardRoot() {
  const session = await auth()

  if (!session?.user) redirect("/login")

  const role = session.user.role
  const routes: Record<string, string> = {
    linab_admin: "/dashboard/linab",
    province_admin: "/dashboard/province",
    club_admin: "/dashboard/club",
    federation_admin: "/dashboard/federation",
    super_admin: "/dashboard/super-admin",
  }

  redirect(routes[role] || "/login")
}
