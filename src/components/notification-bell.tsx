"use client"

import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import { Bell } from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

interface PendingTask {
  key: string
  label: string
  count: number
  href: string
}

export function NotificationBell({ collapsed }: { collapsed: boolean }) {
  const [tasks, setTasks] = useState<PendingTask[]>([])
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    let cancelled = false
    async function tick() {
      try {
        const res = await fetch("/api/notifications", { cache: "no-store" })
        if (!res.ok || cancelled) return
        const data = await res.json()
        if (!cancelled) setTasks(Array.isArray(data.tasks) ? data.tasks : [])
      } catch {
        // silent — the bell simply keeps its last known state
      }
    }
    void tick()
    const id = setInterval(tick, 30_000)
    return () => {
      cancelled = true
      clearInterval(id)
    }
  }, [])

  useEffect(() => {
    if (!open) return
    function onDocClick(e: MouseEvent) {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener("mousedown", onDocClick)
    return () => document.removeEventListener("mousedown", onDocClick)
  }, [open])

  const total = tasks.reduce((sum, t) => sum + t.count, 0)

  return (
    <div ref={rootRef} className="relative">
      <Button
        variant="ghost"
        onClick={() => setOpen((v) => !v)}
        className={cn(
          "w-full justify-start text-white/50 hover:text-white hover:bg-white/10 h-7 text-xs relative",
          collapsed && "lg:justify-center"
        )}
        aria-label={`Notifications (${total} tâche${total > 1 ? "s" : ""} en attente)`}
      >
        <span className="relative shrink-0">
          <Bell className="h-3.5 w-3.5" />
          {total > 0 && (
            <span className="absolute -top-1.5 -right-2 min-w-[14px] h-[14px] px-0.5 rounded-full bg-red-500 text-white text-[9px] font-bold flex items-center justify-center leading-none">
              {total > 99 ? "99+" : total}
            </span>
          )}
        </span>
        <span className={cn("ml-3 text-xs", collapsed && "lg:hidden")}>Notifications</span>
      </Button>

      {open && (
        <div className="absolute bottom-full mb-1 left-0 right-0 z-50 rounded-lg border border-white/10 bg-[#122a19] shadow-2xl overflow-hidden">
          <div className="px-3 py-2 text-[10px] uppercase tracking-wider text-white/40 font-bold border-b border-white/5">
            Tâches en attente
          </div>
          <div className="max-h-64 overflow-y-auto">
            {tasks.length === 0 ? (
              <p className="px-3 py-4 text-xs text-white/50">Aucune tâche en attente — tout est à jour.</p>
            ) : (
              tasks.map((t) => (
                <Link
                  key={t.key}
                  href={t.href}
                  onClick={() => setOpen(false)}
                  className="flex items-center justify-between gap-2 px-3 py-2 text-xs text-white/80 hover:bg-white/10 hover:text-white transition-colors"
                >
                  <span className="min-w-0">{t.label}</span>
                  <span className="shrink-0 min-w-[20px] h-5 px-1.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[11px] font-bold flex items-center justify-center">
                    {t.count}
                  </span>
                </Link>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  )
}
