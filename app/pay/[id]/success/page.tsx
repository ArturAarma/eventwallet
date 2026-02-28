import { getCurrentUser } from '@/app/actions/auth'
import { getPublicEvent } from '@/app/actions/events'
import { completePaymentByChild } from '@/app/actions/payments'
import { Navbar } from '@/components/navbar'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { redirect, notFound } from 'next/navigation'
import Link from 'next/link'
import { CheckCircle, ArrowRight } from 'lucide-react'

export default async function PaymentSuccessPage({ 
  params, 
  searchParams 
}: { 
  params: Promise<{ id: string }>
  searchParams: Promise<{ child?: string }>
}) {
  const { id } = await params
  const { child: childId } = await searchParams
  const user = await getCurrentUser()

  if (!user) {
    redirect('/')
  }

  const { data: event, error } = await getPublicEvent(id)

  if (error || !event) {
    notFound()
  }

  // Mark payment as complete
  if (childId) {
    await completePaymentByChild(id, childId)
  }

  const childName = event.event_children?.find((c: any) => c.id === childId)?.child_name

  return (
    <div className="min-h-screen bg-background">
      <Navbar user={user} />

      <main className="mx-auto flex max-w-lg items-center justify-center px-4 py-16 sm:px-6 lg:px-8">
        <Card className="w-full border-2 border-green-200 bg-card">
          <CardHeader className="text-center">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-green-100">
              <CheckCircle className="h-10 w-10 text-green-600" />
            </div>
            <CardTitle className="text-2xl text-card-foreground">Payment Successful!</CardTitle>
            <CardDescription>
              Thank you for your payment{childName ? ` for ${childName}` : ''}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="rounded-lg bg-muted p-4 text-center">
              <p className="text-sm text-muted-foreground">Event</p>
              <p className="font-medium text-foreground">{event.title}</p>
            </div>

            <p className="text-center text-sm text-muted-foreground">
              A confirmation email will be sent to you shortly. The organizer has been notified of your payment.
            </p>

            <div className="flex flex-col gap-2">
              <Link href={`/pay/${id}`}>
                <Button variant="outline" className="w-full gap-2 bg-transparent">
                  Pay for Another Child
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link href="/dashboard">
                <Button className="w-full">
                  Back to Dashboard
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  )
}
