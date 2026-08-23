import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/utils"

const badgeVariants = cva(
  "inline-flex items-center rounded-md border px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2",
  {
    variants: {
      variant: {
        default: "border-transparent bg-[#1a5632] text-white shadow",
        secondary: "border-transparent bg-[#f5f0e7] text-[#1a5632]",
        destructive: "border-transparent bg-red-600 text-white shadow",
        outline: "text-foreground",
        draft: "border-transparent bg-gray-200 text-gray-700",
        submitted: "border-transparent bg-blue-100 text-blue-700",
        province_approved: "border-transparent bg-purple-100 text-purple-700",
        linab_approved: "border-transparent bg-teal-100 text-teal-700",
        licensed: "border-transparent bg-green-100 text-green-700",
        rejected: "border-transparent bg-red-100 text-red-700",
        pending: "border-transparent bg-amber-100 text-amber-700",
        paid: "border-transparent bg-green-100 text-green-700",
        exempted: "border-transparent bg-indigo-100 text-indigo-700",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
)

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return <div className={cn(badgeVariants({ variant }), className)} {...props} />
}

export { Badge, badgeVariants }
