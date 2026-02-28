import { getCurrentUser } from '@/app/actions/auth'
import { getMyEvents, getAllPublicEvents } from '@/app/actions/events'
import { Navbar } from '@/components/navbar'
import { EventCard } from '@/components/event-card'
import { CreateEventForm } from '@/components/create-event-form'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { Plus, CalendarDays, Users } from 'lucide-react'

export default async function DashboardPage() {
  const user = await getCurrentUser()

  if (!user) {
    redirect('/')
  }

  const isOrganizer = user.role === 'organizer'
  const { data: myEvents } = isOrganizer ? await getMyEvents() : { data: [] }
  const { data: publicEvents } = await getAllPublicEvents()

  return (
    <div className="min-h-screen bg-background">
      <Navbar user={user} />

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-foreground">
            Welcome, {user.full_name || user.email}
          </h1>
          <p className="mt-1 text-muted-foreground">
            {isOrganizer 
              ? 'Manage your school trips and track payments' 
              : 'Browse events and pay for your children'}
          </p>
        </div>

        {isOrganizer ? (
          <Tabs defaultValue="events" className="space-y-6">
            <TabsList>
              <TabsTrigger value="events" className="gap-2">
                <CalendarDays className="h-4 w-4" />
                My Events ({myEvents.length})
              </TabsTrigger>
              <TabsTrigger value="create" className="gap-2">
                <Plus className="h-4 w-4" />
                Create Event
              </TabsTrigger>
            </TabsList>

            <TabsContent value="events">
              {myEvents.length === 0 ? (
                <Card className="bg-card">
                  <CardContent className="flex flex-col items-center justify-center py-12">
                    <CalendarDays className="h-12 w-12 text-muted-foreground" />
                    <h3 className="mt-4 text-lg font-medium text-card-foreground">No events yet</h3>
                    <p className="mt-1 text-muted-foreground">Create your first event to get started</p>
                  </CardContent>
                </Card>
              ) : (
                <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                  {myEvents.map((event: any) => (
                    <EventCard key={event.id} event={event} isOrganizer />
                  ))}
                </div>
              )}
            </TabsContent>

            <TabsContent value="create">
              <div className="mx-auto max-w-2xl">
                <CreateEventForm />
              </div>
            </TabsContent>
          </Tabs>
        ) : (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-semibold text-foreground">Available Events</h2>
              <Link href="/events">
                <Button variant="outline" className="gap-2 bg-transparent">
                  <Users className="h-4 w-4" />
                  Browse All Events
                </Button>
              </Link>
            </div>

            {publicEvents.length === 0 ? (
              <Card className="bg-card">
                <CardContent className="flex flex-col items-center justify-center py-12">
                  <CalendarDays className="h-12 w-12 text-muted-foreground" />
                  <h3 className="mt-4 text-lg font-medium text-card-foreground">No active events</h3>
                  <p className="mt-1 text-muted-foreground">Check back later for new events</p>
                </CardContent>
              </Card>
            ) : (
              <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {publicEvents.map((event: any) => (
                  <EventCard key={event.id} event={event} />
                ))}
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  )
}
