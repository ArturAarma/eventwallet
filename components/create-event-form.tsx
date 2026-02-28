'use client'

import React from "react"

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { createEvent } from '@/app/actions/events'
import { Loader2, Plus } from 'lucide-react'

export function CreateEventForm() {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setLoading(true)
    setError(null)

    const formData = new FormData(e.currentTarget)
    const data = {
      title: formData.get('title') as string,
      description: formData.get('description') as string,
      fee_per_child: parseFloat(formData.get('fee_per_child') as string),
      iban: formData.get('iban') as string,
      bank_name: formData.get('bank_name') as string,
      account_holder: formData.get('account_holder') as string,
      event_date: formData.get('event_date') as string
    }

    const result = await createEvent(data)

    if (result.error) {
      setError(result.error)
      setLoading(false)
      return
    }

    router.push(`/events/${result.data?.id}`)
    router.refresh()
  }

  return (
    <Card className="border-border bg-card">
      <CardHeader>
        <CardTitle className="text-card-foreground">Create New Event</CardTitle>
        <CardDescription>Set up a new school trip or event for parents to fund</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-4">
            <div>
              <Label htmlFor="title">Event Title</Label>
              <Input
                id="title"
                name="title"
                placeholder="e.g., Zoo Field Trip - Grade 3"
                required
                className="mt-1"
              />
            </div>

            <div>
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                name="description"
                placeholder="Describe the event, what's included, etc."
                rows={3}
                className="mt-1"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="fee_per_child">Fee per Child (EUR)</Label>
                <Input
                  id="fee_per_child"
                  name="fee_per_child"
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="25.00"
                  required
                  className="mt-1"
                />
                <p className="mt-1 text-xs text-muted-foreground">
                  5% platform fee will be added on top
                </p>
              </div>

              <div>
                <Label htmlFor="event_date">Event Date</Label>
                <Input
                  id="event_date"
                  name="event_date"
                  type="date"
                  className="mt-1"
                />
              </div>
            </div>
          </div>

          <div className="border-t border-border pt-6">
            <h3 className="mb-4 font-medium text-card-foreground">Bank Account for Payouts</h3>
            <div className="space-y-4">
              <div>
                <Label htmlFor="account_holder">Account Holder Name</Label>
                <Input
                  id="account_holder"
                  name="account_holder"
                  placeholder="School Name or Your Name"
                  required
                  className="mt-1"
                />
              </div>

              <div>
                <Label htmlFor="iban">IBAN</Label>
                <Input
                  id="iban"
                  name="iban"
                  placeholder="DE89 3704 0044 0532 0130 00"
                  required
                  className="mt-1"
                />
              </div>

              <div>
                <Label htmlFor="bank_name">Bank Name</Label>
                <Input
                  id="bank_name"
                  name="bank_name"
                  placeholder="e.g., Deutsche Bank"
                  required
                  className="mt-1"
                />
              </div>
            </div>
          </div>

          {error && <p className="text-sm text-destructive">{error}</p>}

          <Button type="submit" disabled={loading} className="w-full gap-2">
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
            Create Event
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}
