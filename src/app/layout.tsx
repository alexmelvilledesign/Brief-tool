import type { Metadata } from 'next'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth'
import SessionProvider from '@/components/SessionProvider'
import Navbar from '@/components/Navbar'
import './globals.css'

export const metadata: Metadata = {
  title: 'Brief Tool — Resource Allocation',
  description: 'Automatically allocate design work to your team by priority and availability.',
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const session = await getServerSession(authOptions)

  return (
    <html lang="en">
      <body>
        <SessionProvider session={session}>
          {session ? (
            <div className="flex min-h-screen">
              <Navbar />
              <main className="flex-1 ml-60 p-8">{children}</main>
            </div>
          ) : (
            <main>{children}</main>
          )}
        </SessionProvider>
      </body>
    </html>
  )
}
