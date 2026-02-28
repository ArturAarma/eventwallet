import { getCurrentUser } from '@/app/actions/auth'
import { getEvent } from '@/app/actions/events'
import { Navbar } from '@/components/navbar'
import { EventDetail } from '@/components/event-detail'
import { Button } from '@/components/ui/button'
import { redirect, notFound } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'

export default async function EventDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const user = await getCurrentUser()

  if (!user) {
    redirect('/')
  }

  const { data: event, error } = await getEvent(id)

  if (error || !event) {
    notFound()
  }

  // Check if user is the organizer
  if (event.organizer_id !== user.id) {
    redirect(`/pay/${id}`)
  }

  return (
    <div className="min-h-screen bg-background">
      <Navbar user={user} />

      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
        <Link href="/dashboard">
          <Button variant="ghost" className="mb-6 gap-2">
            <ArrowLeft className="h-4 w-4" />
            Back to Dashboard
          </Button>
        </Link>

        <EventDetail event={event} />
      </main>
    </div>
  )
}
