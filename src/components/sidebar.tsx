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
  LogOut,
  LayoutDashboard,
  UserCheck,
  FileText,
  Settings,
  ChevronLeft,
  ChevronRight,
  Trophy,
  Globe,
} from "lucide-react"
import { useState } from "react"
import { signOut } from "next-auth/react"

interface SidebarProps {
  role: string
  userName: string
}

const roleConfig: Record<string, { title: string; color: string; nav: { label: string; href: string; icon: any }[] }> = {
  super_admin: {
    title: "Super Admin",
    color: "bg-indigo-700",
    nav: [
      { label: "Dashboard", href: "/dashboard/super-admin", icon: LayoutDashboard },
      { label: "Provinces", href: "/dashboard/super-admin/provinces", icon: Building2 },
      { label: "Clubs", href: "/dashboard/super-admin/clubs", icon: Shield },
      { label: "Utilisateurs", href: "/dashboard/super-admin/users", icon: UserCheck },
    ],
  },
  linab_admin: {
    title: "LINAB",
    color: "bg-[#1a5632]",
    nav: [
      { label: "Dashboard", href: "/dashboard/linab", icon: LayoutDashboard },
      { label: "Provinces", href: "/dashboard/linab/provinces", icon: Building2 },
      { label: "Clubs", href: "/dashboard/linab/clubs", icon: Shield },
      { label: "Joueurs", href: "/dashboard/linab/players", icon: Users },
      { label: "Licences", href: "/dashboard/linab/licenses", icon: Award },
      { label: "Paramètres", href: "/dashboard/linab/settings", icon: Settings },
    ],
  },
  province_admin: {
    title: "Province",
    color: "bg-purple-700",
    nav: [
      { label: "Dashboard", href: "/dashboard/province", icon: LayoutDashboard },
      { label: "Mes Clubs", href: "/dashboard/province/clubs", icon: Shield },
      { label: "Joueurs", href: "/dashboard/province/players", icon: Users },
      { label: "Licences", href: "/dashboard/province/licenses", icon: Award },
    ],
  },
  club_admin: {
    title: "Club",
    color: "bg-blue-700",
    nav: [
      { label: "Dashboard", href: "/dashboard/club", icon: LayoutDashboard },
      { label: "Mes Joueurs", href: "/dashboard/club/players", icon: Users },
      { label: "Ajouter un Joueur", href: "/dashboard/club/players/new", icon: FileText },
    ],
  },
  federation_admin: {
    title: "Fédération",
    color: "bg-amber-700",
    nav: [
      { label: "Dashboard", href: "/dashboard/federation", icon: LayoutDashboard },
      { label: "Joueurs Licenciés", href: "/dashboard/federation/players", icon: Users },
      { label: "Délivrance", href: "/dashboard/federation/deliver", icon: Award },
      { label: "Licences", href: "/dashboard/federation/licenses", icon: FileText },
    ],
  },
}

export function Sidebar({ role, userName }: SidebarProps) {
  const pathname = usePathname()
  const [collapsed, setCollapsed] = useState(false)
  const config = roleConfig[role] || roleConfig.linab_admin

  return (
    <div
      className={cn(
        "flex flex-col h-screen transition-all duration-300 bg-[#0d1f12] text-white",
        collapsed ? "w-16" : "w-64"
      )}
    >
      {/* Header */}
      <div className={cn("flex items-center gap-3 p-4", collapsed && "justify-center")}>
        <img src="/linab-logo.png" alt="LINAB" className="w-8 h-8 rounded-full object-cover" />
        {!collapsed && (
          <div>
            <div className="text-sm font-semibold">LINAB</div>
            <div className="text-[10px] text-white/60">Gabon Basketball</div>
          </div>
        )}
      </div>

      {/* Role badge */}
      {!collapsed && (
        <div className="px-4 mb-2">
          <div className={cn("text-xs px-2 py-1 rounded-full w-fit text-white/80", config.color)}>
            {config.title}
          </div>
        </div>
      )}

      <Separator className="bg-white/10" />

      {/* Navigation */}
      <nav className="flex-1 p-2 space-y-1 overflow-y-auto">
        {config.nav.map((item) => {
          const Icon = item.icon
          const isActive = pathname === item.href || pathname.startsWith(item.href + "/")
          return (
            <Link key={item.href} href={item.href}>
              <Button
                variant="ghost"
                className={cn(
                  "w-full justify-start text-white/70 hover:text-white hover:bg-white/10",
                  collapsed && "justify-center px-2",
                  isActive && "bg-white/15 text-white font-medium"
                )}
              >
                <Icon className="h-4 w-4 shrink-0" />
                {!collapsed && <span className="ml-3 text-sm">{item.label}</span>}
              </Button>
            </Link>
          )
        })}
      </nav>

      <Separator className="bg-white/10" />

      {/* Footer */}
      <div className="p-2 space-y-1">
        {!collapsed && (
          <div className="px-3 py-2 text-xs text-white/40 truncate">{userName}</div>
        )}
        <Button
          variant="ghost"
          className={cn(
            "w-full justify-start text-white/50 hover:text-white hover:bg-white/10",
            collapsed && "justify-center"
          )}
          onClick={() => signOut({ callbackUrl: "/" })}
        >
          <LogOut className="h-4 w-4" />
          {!collapsed && <span className="ml-3 text-sm">Déconnexion</span>}
        </Button>
        <Button
          variant="ghost"
          className={cn(
            "w-full justify-start text-white/50 hover:text-white hover:bg-white/10",
            collapsed && "justify-center"
          )}
          onClick={() => setCollapsed(!collapsed)}
        >
          {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          {!collapsed && <span className="ml-3 text-sm">Réduire</span>}
        </Button>
      </div>
    </div>
  )
}
