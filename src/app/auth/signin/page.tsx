import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth'
import { redirect } from 'next/navigation'
import SignInButton from './SignInButton'

export default async function SignInPage() {
  const session = await getServerSession(authOptions)
  if (session) redirect('/dashboard')

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="card p-10 w-full max-w-sm text-center space-y-6">
        <div>
          <div className="w-12 h-12 rounded-xl bg-brand-600 flex items-center justify-center text-white font-bold text-xl mx-auto mb-4">
            B
          </div>
          <h1 className="text-2xl font-bold text-gray-900">Brief Tool</h1>
          <p className="text-sm text-gray-500 mt-1">Design team resource allocation</p>
        </div>

        <SignInButton />

        <p className="text-xs text-gray-400">
          Sign in with your work Google account. Only authorised users can access this tool.
        </p>
      </div>
    </div>
  )
}
