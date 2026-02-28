import { getCurrentUser } from '@/app/actions/auth'
import { LoginScreen } from '@/components/login-screen'
import { redirect } from 'next/navigation'

export default async function Home() {
  const user = await getCurrentUser()

  if (user) {
    redirect('/dashboard')
  }

  return <LoginScreen />
}
