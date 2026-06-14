"use client"

import * as React from "react"
import * as ToastPrimitives from "@radix-ui/react-toast"
import { X, CheckCircle, AlertCircle, Info, AlertTriangle } from "lucide-react"

const icons = {
  success: CheckCircle,
  error: AlertCircle,
  info: Info,
  warning: AlertTriangle,
}

const colors = {
  success: "border-green-500 bg-green-50 text-green-800",
  error: "border-red-500 bg-red-50 text-red-800",
  info: "border-blue-500 bg-blue-50 text-blue-800",
  warning: "border-amber-500 bg-amber-50 text-amber-800",
}

type ToastVariant = keyof typeof icons

interface Toast {
  id: string
  message: string
  variant: ToastVariant
}

const ToastContext = React.createContext<{
  addToast: (message: string, variant?: ToastVariant) => void
}>({ addToast: () => {} })

export function useToast() {
  return React.useContext(ToastContext)
}

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = React.useState<Toast[]>([])

  const addToast = React.useCallback((message: string, variant: ToastVariant = "info") => {
    const id = Math.random().toString(36).slice(2)
    setToasts((prev) => [...prev, { id, message, variant }])
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id))
    }, 4000)
  }, [])

  return (
    <ToastContext.Provider value={{ addToast }}>
      {children}
      <ToastPrimitives.Provider>
        {toasts.map((t) => {
          const Icon = icons[t.variant]
          return (
            <ToastPrimitives.Root
              key={t.id}
              open
              onOpenChange={(open) => {
                if (!open) setToasts((prev) => prev.filter((x) => x.id !== t.id))
              }}
              className={`fixed bottom-4 right-4 z-50 flex items-center gap-3 px-4 py-3 rounded-lg border shadow-lg text-sm min-w-[300px] max-w-md ${colors[t.variant]}`}
            >
              <Icon className="h-5 w-5 shrink-0" />
              <span className="flex-1">{t.message}</span>
              <ToastPrimitives.Close className="shrink-0 opacity-60 hover:opacity-100">
                <X className="h-4 w-4" />
              </ToastPrimitives.Close>
            </ToastPrimitives.Root>
          )
        })}
        <ToastPrimitives.Viewport className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 outline-none" />
      </ToastPrimitives.Provider>
    </ToastContext.Provider>
  )
}
