import NextAuth from "next-auth"
import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"

// Minimal auth for middleware - does NOT import Prisma
const { auth: middlewareAuth } = NextAuth({
  providers: [],
  session: { strategy: "jwt" },
})

const roleRoutes: Record<string, string[]> = {
  super_admin: ["/dashboard/super-admin", "/dashboard/linab", "/dashboard/province", "/dashboard/club", "/dashboard/federation"],
  linab_admin: ["/dashboard/linab"],
  province_admin: ["/dashboard/province"],
  club_admin: ["/dashboard/club"],
  federation_admin: ["/dashboard/federation"],
}

const dashboardMap: Record<string, string> = {
  linab_admin: "/dashboard/linab",
  province_admin: "/dashboard/province",
  club_admin: "/dashboard/club",
  federation_admin: "/dashboard/federation",
  super_admin: "/dashboard/super-admin",
}

export default middlewareAuth(function middleware(req: NextRequest & { auth?: any }) {
  const { nextUrl } = req
  const isLoggedIn = !!req.auth
  const role = req.auth?.user?.role as string | undefined

  // Allow public pages and auth API
  if (nextUrl.pathname === "/" || nextUrl.pathname === "/login") return
  if (nextUrl.pathname.startsWith("/api/auth")) return

  // Protect dashboard routes
  const isProtected = ["/dashboard/linab", "/dashboard/super-admin", "/dashboard/province", "/dashboard/club", "/dashboard/federation", "/dashboard/players"]
    .some((p) => nextUrl.pathname.startsWith(p))

  if (isProtected && !isLoggedIn) {
    return NextResponse.redirect(new URL("/login", nextUrl))
  }

  // Allow API through (checked server-side)
  if (nextUrl.pathname.startsWith("/api")) return

  // Role-based access
  if (role && roleRoutes[role]) {
    const hasAccess = roleRoutes[role].some((p) => nextUrl.pathname.startsWith(p))
    if (!hasAccess) {
      return NextResponse.redirect(new URL(dashboardMap[role] || "/", nextUrl))
    }
  }

  return
})

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
}
