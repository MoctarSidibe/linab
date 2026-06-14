import { DefaultSession } from "next-auth"
import { Role } from "@/generated/prisma/client"

declare module "next-auth" {
  interface User {
    role: Role
    federationId?: string | null
    ligueId?: string | null
    provinceId?: string | null
    clubId?: string | null
  }

  interface Session {
    user: {
      id: string
      role: Role
      federationId?: string | null
      ligueId?: string | null
      provinceId?: string | null
      clubId?: string | null
    } & DefaultSession["user"]
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id: string
    role: Role
    federationId?: string | null
    ligueId?: string | null
    provinceId?: string | null
    clubId?: string | null
  }
}
