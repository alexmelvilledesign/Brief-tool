import { NextAuthOptions } from 'next-auth'
import { PrismaAdapter } from '@auth/prisma-adapter'
import GoogleProvider from 'next-auth/providers/google'
import { prisma } from './prisma'

export const authOptions: NextAuthOptions = {
  adapter: PrismaAdapter(prisma) as any,
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
    }),
  ],
  callbacks: {
    async session({ session, user }) {
      if (session.user) {
        session.user.id = user.id
        session.user.role = (user as any).role
      }
      return session
    },
  },
  events: {
    // When a new user is created, assign MANAGER role if their email matches
    // MANAGER_EMAIL, then create a TeamMember record for everyone.
    async createUser({ user }) {
      const updates: Record<string, unknown> = {}

      const managerEmail = process.env.MANAGER_EMAIL
      if (managerEmail && user.email === managerEmail) {
        updates.role = 'MANAGER'
      }

      if (Object.keys(updates).length > 0) {
        await prisma.user.update({ where: { id: user.id }, data: updates })
      }

      // Create a TeamMember record so the user appears in team management.
      await prisma.teamMember.create({ data: { userId: user.id } })
    },
  },
  pages: {
    signIn: '/auth/signin',
  },
  session: {
    strategy: 'database',
  },
}
