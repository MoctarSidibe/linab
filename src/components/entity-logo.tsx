"use client"

import { cn } from "@/lib/utils"
import Image from "next/image"

const FALLBACK = "/linab-logo.png"

interface EntityLogoProps {
  src?: string | null
  alt: string
  size?: "xs" | "sm" | "md" | "lg"
  className?: string
  rounded?: boolean
}

const sizes = {
  xs: "w-8 h-8",
  sm: "w-12 h-12",
  md: "w-16 h-16",
  lg: "w-24 h-24",
}

export function EntityLogo({ src, alt, size = "md", className, rounded = true }: EntityLogoProps) {
  const url = src || FALLBACK

  return (
    <div
      className={cn(
        "relative overflow-hidden bg-white flex items-center justify-center shrink-0",
        rounded ? "rounded-full" : "rounded-lg",
        sizes[size],
        className
      )}
    >
      <Image
        src={url}
        alt={alt}
        fill
        sizes="64px"
        className="object-contain"
        onError={(e) => {
          const target = e.target as HTMLImageElement
          if (target.src !== FALLBACK) {
            target.src = FALLBACK
          }
        }}
      />
    </div>
  )
}