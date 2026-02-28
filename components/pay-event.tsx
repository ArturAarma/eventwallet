'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { createPaymentForChild } from '@/app/actions/payments'
import { 
  CalendarDays, 
  Euro, 
  User, 
  Check, 
  Loader2, 
  CreditCard,
  GraduationCap,
  ExternalLink
} from 'lucide-react'

type PayEventProps = {
  event: {
    id: string
    title: string
    description: string | null
    fee_per_child: number
    platform_fee_percentage: number
    event_date: string | null
    status: string
    iban: string
    bank_name: string | null
    account_holder: string | null
    profiles?: { full_name: string | null; email: string }
    event_children?: { id: string; child_name: string; parent_email: string | null }[]
  }
  existingPayments?: { child_id: string; status: string }[]
}

const SAVED_EMAIL_KEY = 'tripfund_parent_email'
const SAVED_NAME_KEY = 'tripfund_parent_name'

export function PayEvent({ event, existingPayments = [] }: PayEventProps) {
  const router = useRouter()
  const [selectedChild, setSelectedChild] = useState<string | null>(null)
  const [payerName, setPayerName] = useState('')
  const [payerEmail, setPayerEmail] = useState('')
  const [emailVerified, setEmailVerified] = useState(false)
  const [loading, setLoading] = useState(false)
  const [paymentLink, setPaymentLink] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  // Load saved email and name from localStorage on mount
  useEffect(() => {
    const savedEmail = localStorage.getItem(SAVED_EMAIL_KEY)
    const savedName = localStorage.getItem(SAVED_NAME_KEY)
    if (savedEmail) {
      setPayerEmail(savedEmail)
      setEmailVerified(true)
    }
    if (savedName) {
      setPayerName(savedName)
    }
  }, [])

  const children = event.event_children || []
  const baseFee = event.fee_per_child / 100
  const platformFee = baseFee * (event.platform_fee_percentage / 100)
  const totalFee = baseFee + platformFee

  const paidChildIds = existingPayments
    .filter(p => p.status === 'completed')
    .map(p => p.child_id)

  // Filter children by parent email - only show children linked to the entered email
  const myChildren = emailVerified 
    ? children.filter(c => c.parent_email?.toLowerCase() === payerEmail.toLowerCase())
    : []
  
  const availableChildren = myChildren.filter(c => !paidChildIds.includes(c.id))
  const myPaidChildren = myChildren.filter(c => paidChildIds.includes(c.id))

  const handleVerifyEmail = () => {
    if (payerEmail.trim()) {
      // Save email to localStorage
      localStorage.setItem(SAVED_EMAIL_KEY, payerEmail.trim())
      setEmailVerified(true)
      setSelectedChild(null)
    }
  }

  const handleChangeEmail = () => {
    localStorage.removeItem(SAVED_EMAIL_KEY)
    setEmailVerified(false)
    setSelectedChild(null)
    setPayerEmail('')
  }

  // Save name when it changes
  const handleNameChange = (name: string) => {
    setPayerName(name)
    if (name.trim()) {
      localStorage.setItem(SAVED_NAME_KEY, name.trim())
    }
  }

  const handlePay = async () => {
    if (!selectedChild || !payerName.trim() || !payerEmail.trim()) return

    setLoading(true)
    setError(null)

    const result = await createPaymentForChild(
      event.id,
      selectedChild,
      payerEmail.trim(),
      payerName.trim()
    )

    if (result.error) {
      setError(result.error)
      setLoading(false)
      return
    }

    if (result.data?.paymentLink) {
      setPaymentLink(result.data.paymentLink)
    }

    setLoading(false)
  }

  if (event.status !== 'active') {
    return (
      <div className="flex min-h-[50vh] flex-col items-center justify-center">
        <GraduationCap className="h-16 w-16 text-muted-foreground" />
        <h2 className="mt-4 text-xl font-semibold text-foreground">Event Not Available</h2>
        <p className="mt-2 text-muted-foreground">
          This event is no longer accepting payments.
        </p>
      </div>
    )
  }

  if (paymentLink) {
    return (
      <div className="mx-auto max-w-lg">
        <Card className="border-2 border-primary/20 bg-card">
          <CardHeader className="text-center">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-primary/10">
              <CreditCard className="h-8 w-8 text-primary" />
            </div>
            <CardTitle className="text-card-foreground">Payment Link Ready</CardTitle>
            <CardDescription>
              Click the button below to complete your payment securely via Stripe
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="rounded-lg bg-muted p-4">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Event Fee</span>
                <span className="text-foreground">{baseFee.toFixed(2)} EUR</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Platform Fee (5%)</span>
                <span className="text-foreground">{platformFee.toFixed(2)} EUR</span>
              </div>
              <div className="mt-2 flex justify-between border-t border-border pt-2">
                <span className="font-medium text-foreground">Total</span>
                <span className="font-bold text-foreground">{totalFee.toFixed(2)} EUR</span>
              </div>
            </div>

            <Button asChild className="w-full gap-2" size="lg">
              <a href={paymentLink} target="_blank" rel="noopener noreferrer">
                <ExternalLink className="h-5 w-5" />
                Pay Now with Stripe
              </a>
            </Button>

            <p className="text-center text-xs text-muted-foreground">
              You will be redirected to Stripe&apos;s secure payment page
            </p>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      {/* Event Info */}
      <Card className="bg-card">
        <CardHeader>
          <div className="flex items-start justify-between">
            <div>
              <CardTitle className="text-xl text-card-foreground">{event.title}</CardTitle>
              {event.profiles && (
                <CardDescription>
                  Organized by {event.profiles.full_name || event.profiles.email}
                </CardDescription>
              )}
            </div>
            <Badge>Active</Badge>
          </div>
        </CardHeader>
        <CardContent>
          {event.description && (
            <p className="mb-4 text-muted-foreground">{event.description}</p>
          )}
          <div className="flex flex-wrap gap-4 text-sm">
            {event.event_date && (
              <span className="flex items-center gap-1 text-muted-foreground">
                <CalendarDays className="h-4 w-4" />
                {new Date(event.event_date).toLocaleDateString()}
              </span>
            )}
            <span className="flex items-center gap-1 font-medium text-foreground">
              <Euro className="h-4 w-4" />
              {totalFee.toFixed(2)} EUR per child
            </span>
          </div>
        </CardContent>
      </Card>

      {/* Step 1: Enter Email */}
      <Card className="bg-card">
        <CardHeader>
          <CardTitle className="text-base text-card-foreground">1. Enter Your Email</CardTitle>
          <CardDescription>Use the email address your teacher registered for your child</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {!emailVerified ? (
            <div className="flex gap-2">
              <Input
                type="email"
                placeholder="your.email@example.com"
                value={payerEmail}
                onChange={(e) => setPayerEmail(e.target.value)}
                className="flex-1"
              />
              <Button onClick={handleVerifyEmail} disabled={!payerEmail.trim()}>
                Find My Children
              </Button>
            </div>
          ) : (
            <div className="flex items-center justify-between rounded-lg bg-muted p-3">
              <div className="flex items-center gap-2">
                <Check className="h-4 w-4 text-green-600" />
                <span className="font-medium text-foreground">{payerEmail}</span>
              </div>
              <Button variant="ghost" size="sm" onClick={handleChangeEmail}>
                Change
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Step 2: Select Child */}
      {emailVerified && (
        <Card className="bg-card">
          <CardHeader>
            <CardTitle className="text-base text-card-foreground">2. Select Your Child</CardTitle>
            <CardDescription>Choose the child you want to pay for</CardDescription>
          </CardHeader>
          <CardContent>
            {myChildren.length === 0 ? (
              <div className="rounded-lg bg-amber-50 p-4 text-center">
                <User className="mx-auto h-8 w-8 text-amber-600" />
                <p className="mt-2 font-medium text-foreground">No children found</p>
                <p className="text-sm text-muted-foreground">
                  No children are registered with the email <strong>{payerEmail}</strong>. 
                  Please check with the event organizer or try a different email.
                </p>
              </div>
            ) : availableChildren.length === 0 ? (
              <div className="rounded-lg bg-green-50 p-4 text-center">
                <Check className="mx-auto h-8 w-8 text-green-600" />
                <p className="mt-2 font-medium text-foreground">All your children have been paid for!</p>
                <p className="text-sm text-muted-foreground">Thank you for your payment.</p>
              </div>
            ) : (
              <RadioGroup value={selectedChild || ''} onValueChange={setSelectedChild}>
                <div className="space-y-2">
                  {availableChildren.map((child) => (
                    <div key={child.id} className="flex items-center space-x-3 rounded-lg border border-border p-3 hover:bg-muted/50">
                      <RadioGroupItem value={child.id} id={child.id} />
                      <Label htmlFor={child.id} className="flex-1 cursor-pointer">
                        <div className="flex items-center gap-2">
                          <User className="h-4 w-4 text-muted-foreground" />
                          <span className="font-medium text-foreground">{child.child_name}</span>
                        </div>
                      </Label>
                    </div>
                  ))}
                </div>
              </RadioGroup>
            )}

            {/* Show already paid children */}
            {myPaidChildren.length > 0 && (
              <div className="mt-4 border-t border-border pt-4">
                <p className="mb-2 text-sm font-medium text-muted-foreground">Already Paid:</p>
                <div className="space-y-2">
                  {myPaidChildren.map((child) => (
                    <div key={child.id} className="flex items-center justify-between rounded-lg bg-green-50 p-3">
                      <span className="text-foreground">{child.child_name}</span>
                      <Badge variant="secondary" className="bg-green-100 text-green-800">Paid</Badge>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Payer Info */}
      {emailVerified && availableChildren.length > 0 && selectedChild && (
        <Card className="bg-card">
          <CardHeader>
            <CardTitle className="text-base text-card-foreground">3. Your Name</CardTitle>
            <CardDescription>Enter your name for the payment receipt</CardDescription>
          </CardHeader>
          <CardContent>
            <div>
              <Label htmlFor="payerName">Your Name</Label>
              <Input
                id="payerName"
                placeholder="John Smith"
                value={payerName}
                onChange={(e) => handleNameChange(e.target.value)}
                className="mt-1"
              />
            </div>
          </CardContent>
        </Card>
      )}

      {/* Payment Summary */}
      {emailVerified && selectedChild && payerName && (
        <Card className="bg-card">
          <CardHeader>
            <CardTitle className="text-base text-card-foreground">4. Payment Summary</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="rounded-lg bg-muted p-4">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Event Fee</span>
                <span className="text-foreground">{baseFee.toFixed(2)} EUR</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Platform Fee (5%)</span>
                <span className="text-foreground">{platformFee.toFixed(2)} EUR</span>
              </div>
              <div className="mt-2 flex justify-between border-t border-border pt-2">
                <span className="font-medium text-foreground">Total</span>
                <span className="font-bold text-foreground">{totalFee.toFixed(2)} EUR</span>
              </div>
            </div>

            {error && <p className="text-sm text-destructive">{error}</p>}

            <Button 
              className="w-full gap-2" 
              size="lg"
              onClick={handlePay}
              disabled={loading}
            >
              {loading ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : (
                <CreditCard className="h-5 w-5" />
              )}
              Generate Payment Link
            </Button>

            <p className="text-center text-xs text-muted-foreground">
              A secure Stripe payment link will be generated for you
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
