import NextAuth from "next-auth"
import Credentials from "next-auth/providers/credentials"
import bcrypt from "bcryptjs"
import { prisma } from "./prisma"
import type { Role } from "@/generated/prisma/client"

export const { handlers, signIn, signOut, auth } = NextAuth({
  providers: [
    Credentials({
      name: "credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Mot de passe", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) return null

        const email = String(credentials.email).trim().toLowerCase()
        const password = String(credentials.password)

        const user = await prisma.user.findUnique({ where: { email } })
        if (!user) return null

        const passwordMatch = await bcrypt.compare(password, user.password)
        if (!passwordMatch) return null

        return {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role,
          canManageCalendar: user.canManageCalendar,
          federationId: user.federationId,
          ligueId: user.ligueId,
          provinceId: user.provinceId,
          clubId: user.clubId,
        }
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id
        token.role = (user as any).role
        token.canManageCalendar = (user as any).canManageCalendar ?? false
        token.federationId = (user as any).federationId
        token.ligueId = (user as any).ligueId
        token.provinceId = (user as any).provinceId
        token.clubId = (user as any).clubId
      }
      return token
    },
    async session({ session, token }) {
      session.user.id = token.id as string
      session.user.role = token.role as Role
      session.user.canManageCalendar = (token.canManageCalendar as boolean) ?? false
      session.user.federationId = token.federationId as string | null
      session.user.ligueId = token.ligueId as string | null
      session.user.provinceId = token.provinceId as string | null
      session.user.clubId = token.clubId as string | null
      return session
    },
  },
  pages: {
    signIn: "/login",
  },
  session: {
    strategy: "jwt",
  },
})
