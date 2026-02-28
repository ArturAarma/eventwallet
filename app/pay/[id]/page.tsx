import { getCurrentUser } from '@/app/actions/auth'
import { getPublicEvent } from '@/app/actions/events'
import { getPaymentsByEvent } from '@/app/actions/payments'
import { Navbar } from '@/components/navbar'
import { PayEvent } from '@/components/pay-event'
import { Button } from '@/components/ui/button'
import { redirect, notFound } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'

export default async function PayPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const user = await getCurrentUser()

  if (!user) {
    redirect('/')
  }

  const { data: event, error } = await getPublicEvent(id)

  if (error || !event) {
    notFound()
  }

  const { data: payments } = await getPaymentsByEvent(id)

  return (
    <div className="min-h-screen bg-background">
      <Navbar user={user} />

      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
        <Link href="/events">
          <Button variant="ghost" className="mb-6 gap-2">
            <ArrowLeft className="h-4 w-4" />
            Back to Events
          </Button>
        </Link>

        <PayEvent event={event} existingPayments={payments} />
      </main>
    </div>
  )
}
