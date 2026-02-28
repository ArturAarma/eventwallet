'use client'

import Link from 'next/link'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import { CalendarDays, Users, Euro, ArrowRight } from 'lucide-react'

type EventCardProps = {
  event: {
    id: string
    title: string
    description: string | null
    fee_per_child: number
    platform_fee_percentage: number
    event_date: string | null
    status: string
    event_children?: { id: string }[]
    payments?: { id: string; status: string; amount: number }[]
  }
  isOrganizer?: boolean
}

export function EventCard({ event, isOrganizer = false }: EventCardProps) {
  const childCount = event.event_children?.length || 0
  const paidCount = event.payments?.filter(p => p.status === 'completed').length || 0
  const totalFee = (event.fee_per_child / 100)
  const platformFee = totalFee * (event.platform_fee_percentage / 100)
  const totalWithFee = totalFee + platformFee
  
  const progress = childCount > 0 ? (paidCount / childCount) * 100 : 0
  const totalCollected = event.payments
    ?.filter(p => p.status === 'completed')
    .reduce((sum, p) => sum + p.amount, 0) || 0

  return (
    <Card className="overflow-hidden border-border bg-card transition-shadow hover:shadow-md">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <div>
            <CardTitle className="text-lg text-card-foreground">{event.title}</CardTitle>
            {event.event_date && (
              <CardDescription className="mt-1 flex items-center gap-1">
                <CalendarDays className="h-3 w-3" />
                {new Date(event.event_date).toLocaleDateString()}
              </CardDescription>
            )}
          </div>
          <Badge
            variant={event.status === 'active' ? 'default' : event.status === 'completed' ? 'secondary' : 'destructive'}
          >
            {event.status}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {event.description && (
          <p className="line-clamp-2 text-sm text-muted-foreground">{event.description}</p>
        )}

        <div className="flex items-center justify-between text-sm">
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-1 text-muted-foreground">
              <Users className="h-4 w-4" />
              {childCount} children
            </span>
            <span className="flex items-center gap-1 font-medium text-foreground">
              <Euro className="h-4 w-4" />
              {totalWithFee.toFixed(2)} per child
            </span>
          </div>
        </div>

        {isOrganizer && childCount > 0 && (
          <div className="space-y-2">
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Payment progress</span>
              <span className="font-medium text-foreground">{paidCount} / {childCount} paid</span>
            </div>
            <Progress value={progress} className="h-2" />
            <p className="text-xs text-muted-foreground">
              Collected: {(totalCollected / 100).toFixed(2)} EUR
            </p>
          </div>
        )}

        <Link href={isOrganizer ? `/events/${event.id}` : `/pay/${event.id}`}>
          <Button variant="outline" className="w-full gap-2 bg-transparent">
            {isOrganizer ? 'Manage Event' : 'View & Pay'}
            <ArrowRight className="h-4 w-4" />
          </Button>
        </Link>
      </CardContent>
    </Card>
  )
}
