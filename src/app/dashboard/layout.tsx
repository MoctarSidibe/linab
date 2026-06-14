import { auth } from "@/lib/auth"
import { redirect } from "next/navigation"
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

  // Redirect to the correct dashboard based on role
  const dashboardMap: Record<string, string> = {
    linab_admin: "/dashboard/linab",
    province_admin: "/dashboard/province",
    club_admin: "/dashboard/club",
    federation_admin: "/dashboard/federation",
    super_admin: "/dashboard/super-admin",
  }

  return (
    <div className="flex h-screen overflow-hidden">
      <Sidebar role={role} userName={name} />
      <main className="flex-1 overflow-y-auto p-6 bg-[#f8f6f0]">{children}</main>
    </div>
  )
}
