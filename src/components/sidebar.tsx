"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import {
  Users,
  Shield,
  Building2,
  Award,
  Trophy,
  Medal,
  CalendarDays,
  ShieldCheck,
  LogOut,
  LayoutDashboard,
  UserCheck,
  FileText,
  ChevronLeft,
  ChevronRight,
  Menu,
  X,
  type LucideIcon,
} from "lucide-react"
import { useState } from "react"
import { signOut } from "next-auth/react"
import { RoleBadge } from "@/components/role-badge"
import { EntityLogo } from "@/components/entity-logo"
import { NotificationBell } from "@/components/notification-bell"

interface SidebarProps {
  role: string
  userName: string
  entityLogo?: string | null
  ligueTitle?: string
}

const roleConfig: Record<string, { title: string; color: string; nav: { label: string; href: string; icon: LucideIcon }[] }> = {
  admin_technique: {
    title: "Administrateur Technique",
    color: "bg-[#1a5632]",
    nav: [
      { label: "Dashboard", href: "/dashboard/linab", icon: LayoutDashboard },
      { label: "Ligues Provinciales", href: "/dashboard/super-admin/provinces", icon: Building2 },
      { label: "Championnats", href: "/dashboard/super-admin/championnats", icon: Trophy },
      { label: "Tournois", href: "/dashboard/super-admin/tournois", icon: Medal },
      { label: "Calendrier . Classement . Stats", href: "/dashboard/super-admin/calendrier", icon: CalendarDays },
      { label: "Clubs", href: "/dashboard/super-admin/clubs", icon: Shield },
      { label: "Joueurs", href: "/dashboard/linab/players", icon: Users },
      { label: "Licences", href: "/dashboard/linab/licenses", icon: Award },
      { label: "Utilisateurs", href: "/dashboard/super-admin/users", icon: UserCheck },
      { label: "Permissions", href: "/dashboard/super-admin/permissions", icon: ShieldCheck },
    ],
  },
  secretaire_general: {
      title: "Secrétaire Général",
      color: "bg-teal-700",
      nav: [
        { label: "Dashboard", href: "/dashboard/secretaire", icon: LayoutDashboard },
        { label: "Joueurs", href: "/dashboard/linab/players", icon: Users },
        { label: "Licences", href: "/dashboard/linab/licenses", icon: Award },
      ],
    },
    secretaire_general_adjoint: {
      title: "SG Adjoint",
      color: "bg-teal-600",
      nav: [
        { label: "Dashboard", href: "/dashboard/secretaire", icon: LayoutDashboard },
        { label: "Joueurs", href: "/dashboard/linab/players", icon: Users },
        { label: "Licences", href: "/dashboard/linab/licenses", icon: Award },
      ],
    },
    president_linab: {
      title: "Président de la LINAB",
      color: "bg-amber-700",
      nav: [
        { label: "Dashboard", href: "/dashboard/directeur", icon: LayoutDashboard },
        { label: "Délivrance", href: "/dashboard/federation/deliver", icon: Award },
        { label: "Licences", href: "/dashboard/linab/licenses", icon: FileText },
      ],
    },
    vice_president: {
      title: "Vice-Président",
      color: "bg-amber-600",
      nav: [
        { label: "Dashboard", href: "/dashboard/directeur", icon: LayoutDashboard },
        { label: "Délivrance", href: "/dashboard/federation/deliver", icon: Award },
        { label: "Licences", href: "/dashboard/linab/licenses", icon: FileText },
      ],
    },
    province_admin: {
      title: "Admin Ligue Provinciale",
      color: "bg-purple-700",
      nav: [
        { label: "Dashboard", href: "/dashboard/province", icon: LayoutDashboard },
        { label: "Mes Clubs", href: "/dashboard/province/clubs", icon: Shield },
        { label: "Joueurs", href: "/dashboard/province/players", icon: Users },
        { label: "Licences", href: "/dashboard/province/licenses", icon: Award },
      ],
    },
    club_admin: {
      title: "Admin Club",
      color: "bg-blue-700",
      nav: [
        { label: "Dashboard", href: "/dashboard/club", icon: LayoutDashboard },
        { label: "Mes Joueurs", href: "/dashboard/club/players", icon: Users },
        { label: "Ajouter un Joueur", href: "/dashboard/club/players/new", icon: FileText },
      ],
    },
    treasurer: {
      title: "Trésorier",
      color: "bg-rose-700",
      nav: [
        { label: "Dashboard", href: "/dashboard/treasurer", icon: LayoutDashboard },
        { label: "Validation Paiements", href: "/dashboard/treasurer/players", icon: Users },
      ],
    },
    treasurer_adjoint: {
      title: "Trésorier Adjoint",
      color: "bg-rose-600",
      nav: [
        { label: "Dashboard", href: "/dashboard/treasurer", icon: LayoutDashboard },
        { label: "Validation Paiements", href: "/dashboard/treasurer/players", icon: Users },
      ],
    },
    communication: {
      title: "Communication",
      color: "bg-sky-700",
      nav: [
        { label: "Dashboard", href: "/dashboard/communication", icon: LayoutDashboard },
      ],
    },
}

export function Sidebar({ role, userName, entityLogo, ligueTitle }: SidebarProps) {
  const pathname = usePathname()
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const config = roleConfig[role] || roleConfig.admin_technique

  const bestMatchHref = config.nav
    .filter((n) => pathname === n.href || pathname.startsWith(n.href + "/"))
    .sort((a, b) => b.href.length - a.href.length)[0]?.href

  return (
    <>
      {/* Mobile top bar */}
      <div className="lg:hidden fixed top-0 inset-x-0 z-40 h-14 bg-[#0d1f12] text-white flex items-center gap-3 px-3 border-b border-white/10">
        <Button
          variant="ghost"
          size="icon"
          className="text-white hover:bg-white/10 hover:text-white"
          onClick={() => setMobileOpen(true)}
          aria-label="Ouvrir le menu"
        >
          <Menu className="h-5 w-5" />
        </Button>
        <EntityLogo src={entityLogo} alt={ligueTitle || "LINAB"} size="xs" />
        <div className="text-sm font-bold truncate">{ligueTitle || "LINAB"}</div>
      </div>

      {/* Mobile backdrop */}
      {mobileOpen && (
        <div
          className="lg:hidden fixed inset-0 z-50 bg-black/60"
          onClick={() => setMobileOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Drawer (mobile) / static rail (desktop) */}
      <div
        className={cn(
          "flex flex-col h-dvh bg-[#0d1f12] text-white overflow-hidden",
          "fixed inset-y-0 left-0 z-50 w-72 transition-transform duration-300 ease-in-out",
          "lg:static lg:z-auto lg:translate-x-0 lg:shrink-0",
          mobileOpen ? "translate-x-0" : "-translate-x-full",
          collapsed ? "lg:w-16" : "lg:w-72"
        )}
      >
        {/* Header */}
        <div
          className={cn(
            "relative bg-gradient-to-b from-white/[0.08] to-transparent border-b border-white/10 px-4 py-2",
            collapsed && "lg:px-2 lg:py-3"
          )}
        >
          <button
            className="lg:hidden absolute right-3 top-3 p-1 text-white/70 hover:text-white"
            onClick={() => setMobileOpen(false)}
            aria-label="Fermer le menu"
          >
            <X className="h-5 w-5" />
          </button>
          <div className={cn("flex items-center gap-3", collapsed && "lg:justify-center")}>
            <EntityLogo
              src={entityLogo}
              alt={ligueTitle || "LINAB"}
              size="md"
              className={cn("ring-1 ring-white/20 shadow-lg", collapsed ? "lg:!w-9 lg:!h-9" : "!w-12 !h-12")}
            />
            <div className={cn("min-w-0", collapsed && "lg:hidden")}>
              <div className="text-xs font-bold leading-snug truncate">Ligue Nationale de Basket-Ball</div>
              <div className="mt-1 flex flex-wrap items-center gap-1">
                <span className="inline-flex items-center gap-1 text-[10px] uppercase tracking-wider bg-white/10 text-white/70 px-1.5 py-0.5 rounded-full">
                  <svg viewBox="0 0 3 2" className="h-2.5 w-3.5 shrink-0" aria-hidden="true">
                    <rect width="3" height="0.667" y="0" fill="#009e60" />
                    <rect width="3" height="0.667" y="0.667" fill="#fcd116" />
                    <rect width="3" height="0.667" y="1.334" fill="#3a75c4" />
                  </svg>
                  Gabon Basketball
                </span>
                <RoleBadge role={role} />
              </div>
              {userName && (
                <div
                  className={cn("mt-1 flex items-start gap-1.5 min-w-0", collapsed && "lg:hidden")}
                  title={userName}
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shrink-0 mt-1 shadow-[0_0_4px_rgba(52,211,153,0.8)]" aria-hidden="true" />
                  <span className="text-[11px] font-semibold text-white/85 leading-snug whitespace-normal break-words">{userName}</span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 min-h-0 px-3 py-1 space-y-0 overflow-y-auto">
          {config.nav.map((item) => {
            const Icon = item.icon
            const isActive = bestMatchHref === item.href
            return (
              <Link key={item.href} href={item.href} onClick={() => setMobileOpen(false)}>
                <Button
                  variant="ghost"
                  className={cn(
                    "w-full justify-start text-white/70 hover:text-white hover:bg-white/10 h-7 px-3 text-xs",
                    collapsed && "lg:justify-center lg:px-2",
                    isActive && "bg-white/15 text-white font-medium"
                  )}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className={cn("ml-2.5", collapsed && "lg:hidden")}>{item.label}</span>
                </Button>
              </Link>
            )
          })}
        </nav>

        <Separator className="bg-white/10" />

        {/* Footer — actions */}
        <div className="px-1.5 pb-1.5 space-y-0">
          <NotificationBell collapsed={collapsed} />
          <Button
            variant="ghost"
            className={cn(
              "w-full justify-start text-white/50 hover:text-white hover:bg-white/10 h-7 text-xs",
              collapsed && "lg:justify-center"
            )}
            onClick={() => signOut({ callbackUrl: "/" })}
          >
            <LogOut className="h-3.5 w-3.5" />
            <span className={cn("ml-3 text-xs", collapsed && "lg:hidden")}>Déconnexion</span>
          </Button>
          <Button
            variant="ghost"
            className={cn(
              "hidden lg:flex w-full justify-start text-white/50 hover:text-white hover:bg-white/10 h-7 text-xs",
              collapsed && "lg:justify-center"
            )}
            onClick={() => setCollapsed(!collapsed)}
          >
            {collapsed ? <ChevronRight className="h-3.5 w-3.5" /> : <ChevronLeft className="h-3.5 w-3.5" />}
            <span className={cn("ml-3 text-xs", collapsed && "lg:hidden")}>Réduire</span>
          </Button>
        </div>
      </div>
    </>
  )
}
