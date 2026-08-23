import NextAuth from "next-auth"
import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"

// Minimal auth for proxy - does NOT import Prisma
const { auth: proxyAuth } = NextAuth({
  providers: [],
  session: { strategy: "jwt" },
})

const roleRoutes: Record<string, string[]> = {
  admin_technique: ["/dashboard/linab", "/dashboard/super-admin", "/dashboard/province", "/dashboard/club", "/dashboard/treasurer", "/dashboard/secretaire", "/dashboard/directeur", "/dashboard/communication"],
  secretaire_general: ["/dashboard/secretaire", "/dashboard/linab"],
  president_linab: ["/dashboard/directeur", "/dashboard/linab", "/dashboard/federation"],
  vice_president: ["/dashboard/directeur", "/dashboard/linab", "/dashboard/federation"],
  secretaire_general_adjoint: ["/dashboard/secretaire", "/dashboard/linab"],
  treasurer: ["/dashboard/treasurer"],
  treasurer_adjoint: ["/dashboard/treasurer"],
  province_admin: ["/dashboard/province"],
  club_admin: ["/dashboard/club"],
  communication: ["/dashboard/communication"],
}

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

export default proxyAuth(function proxy(req: NextRequest & { auth?: any }) {
  const { nextUrl } = req
  const isLoggedIn = !!req.auth
  const role = req.auth?.user?.role as string | undefined

  // Allow public pages and auth API
  if (nextUrl.pathname === "/" || nextUrl.pathname === "/login") return
  if (nextUrl.pathname.startsWith("/api/auth")) return

  // Protect dashboard routes
  const isProtected = ["/dashboard/linab", "/dashboard/super-admin", "/dashboard/province", "/dashboard/club", "/dashboard/treasurer", "/dashboard/secretaire", "/dashboard/directeur", "/dashboard/players", "/dashboard/communication"]
    .some((p) => nextUrl.pathname.startsWith(p))

  if (isProtected && !isLoggedIn) {
    return NextResponse.redirect(new URL("/login", nextUrl))
  }

  // Allow API through (checked server-side)
  if (nextUrl.pathname.startsWith("/api")) return

  // Role-based access
  if (role && roleRoutes[role]) {
    const hasAccess = roleRoutes[role].some((p) => nextUrl.pathname.startsWith(p))
    // Exception: users granted calendar score-entry may access the Calendrier page
    const calendarAccess =
      req.auth?.user?.canManageCalendar === true &&
      nextUrl.pathname.startsWith("/dashboard/super-admin/calendrier")
    if (!hasAccess && !calendarAccess) {
      return NextResponse.redirect(new URL(dashboardMap[role] || "/", nextUrl))
    }
  }

  return
})

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico).*)"],
}
