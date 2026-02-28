'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { signOut } from '@/app/actions/auth'
import { GraduationCap, LogOut, LayoutDashboard, CalendarDays } from 'lucide-react'
import type { Profile } from '@/lib/database.types'

export function Navbar({ user }: { user: Profile | null }) {
  const router = useRouter()

  const handleSignOut = async () => {
    await signOut()
    router.refresh()
  }

  return (
    <nav className="border-b border-border bg-card">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <GraduationCap className="h-8 w-8 text-primary" />
            <span className="text-xl font-bold text-foreground">TripFund</span>
          </Link>

          <div className="flex items-center gap-4">
            {user ? (
              <>
                <Link href="/events">
                  <Button variant="ghost" size="sm" className="gap-2">
                    <CalendarDays className="h-4 w-4" />
                    Browse Events
                  </Button>
                </Link>
                <Link href="/dashboard">
                  <Button variant="ghost" size="sm" className="gap-2">
                    <LayoutDashboard className="h-4 w-4" />
                    Dashboard
                  </Button>
                </Link>
                <span className="text-sm text-muted-foreground">
                  {user.full_name || user.email}
                </span>
                <Button variant="outline" size="sm" onClick={handleSignOut} className="gap-2 bg-transparent">
                  <LogOut className="h-4 w-4" />
                  Sign Out
                </Button>
              </>
            ) : (
              <Link href="/">
                <Button size="sm">Sign In</Button>
              </Link>
            )}
          </div>
        </div>
      </div>
    </nav>
  )
}
