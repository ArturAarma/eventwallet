import { getCurrentUser } from '@/app/actions/auth'
import { getAllPublicEvents } from '@/app/actions/events'
import { Navbar } from '@/components/navbar'
import { EventCard } from '@/components/event-card'
import { Card, CardContent } from '@/components/ui/card'
import { redirect } from 'next/navigation'
import { CalendarDays } from 'lucide-react'

export default async function EventsPage() {
  const user = await getCurrentUser()

  if (!user) {
    redirect('/')
  }

  const { data: events } = await getAllPublicEvents()

  return (
    <div className="min-h-screen bg-background">
      <Navbar user={user} />

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-foreground">Browse Events</h1>
          <p className="mt-1 text-muted-foreground">
            Find school trips and events to pay for your children
          </p>
        </div>

        {events.length === 0 ? (
          <Card className="bg-card">
            <CardContent className="flex flex-col items-center justify-center py-12">
              <CalendarDays className="h-12 w-12 text-muted-foreground" />
              <h3 className="mt-4 text-lg font-medium text-card-foreground">No active events</h3>
              <p className="mt-1 text-muted-foreground">Check back later for new events</p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {events.map((event: any) => (
              <EventCard key={event.id} event={event} />
            ))}
          </div>
        )}
      </main>
    </div>
  )
}
