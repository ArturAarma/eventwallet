'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { signInAsTestUser } from '@/app/actions/auth'
import { TEST_USERS } from '@/lib/test-users'
import { GraduationCap, Users, User, Loader2 } from 'lucide-react'

export function LoginScreen() {
  const router = useRouter()
  const [loading, setLoading] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const handleTestLogin = async (userKey: keyof typeof TEST_USERS) => {
    setLoading(userKey)
    setError(null)

    const result = await signInAsTestUser(userKey)

    if (result.error) {
      setError(result.error)
      setLoading(null)
      return
    }

    router.push('/dashboard')
    router.refresh()
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background p-4">
      <div className="mb-8 flex flex-col items-center">
        <GraduationCap className="h-16 w-16 text-primary" />
        <h1 className="mt-4 text-4xl font-bold text-foreground">TripFund</h1>
        <p className="mt-2 text-center text-muted-foreground">
          School trip funding made simple and transparent
        </p>
      </div>

      <div className="grid w-full max-w-3xl gap-6 md:grid-cols-2">
        <Card className="border-2 border-primary/20 bg-card">
          <CardHeader>
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10">
                <Users className="h-5 w-5 text-primary" />
              </div>
              <div>
                <CardTitle className="text-card-foreground">Teacher / Organizer</CardTitle>
                <CardDescription>Create and manage events</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <p className="mb-4 text-sm text-muted-foreground">
              Create school trips, add children, track payments, and manage expenses.
            </p>
            <Button
              className="w-full"
              onClick={() => handleTestLogin('organizer')}
              disabled={loading !== null}
            >
              {loading === 'organizer' ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : null}
              Sign in as Teacher
            </Button>
          </CardContent>
        </Card>

        <Card className="border-2 border-border bg-card">
          <CardHeader>
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-muted">
                <User className="h-5 w-5 text-muted-foreground" />
              </div>
              <div>
                <CardTitle className="text-card-foreground">Parent</CardTitle>
                <CardDescription>Pay for your children</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <p className="mb-4 text-sm text-muted-foreground">
              Browse events, select your child, and pay securely via Stripe.
            </p>
            <div className="flex flex-col gap-2">
              <Button
                variant="outline"
                className="w-full bg-transparent"
                onClick={() => handleTestLogin('parent1')}
                disabled={loading !== null}
              >
                {loading === 'parent1' ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : null}
                John Smith (Parent 1)
              </Button>
              <Button
                variant="outline"
                className="w-full bg-transparent"
                onClick={() => handleTestLogin('parent2')}
                disabled={loading !== null}
              >
                {loading === 'parent2' ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : null}
                Sarah Wilson (Parent 2)
              </Button>
              <Button
                variant="outline"
                className="w-full bg-transparent"
                onClick={() => handleTestLogin('parent3')}
                disabled={loading !== null}
              >
                {loading === 'parent3' ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : null}
                Mike Brown (Parent 3)
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      {error && (
        <p className="mt-4 text-sm text-destructive">{error}</p>
      )}

      <p className="mt-8 text-center text-xs text-muted-foreground">
        MVP Demo - One-click test users for easy testing
      </p>
    </div>
  )
}
