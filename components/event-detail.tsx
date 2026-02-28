'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { 
  addChildToEvent, 
  addMultipleChildren, 
  removeChild, 
  addExpense, 
  removeExpense,
  updateEventStatus 
} from '@/app/actions/events'
import { 
  Users, 
  Euro, 
  Plus, 
  Trash2, 
  Check, 
  X, 
  Copy, 
  ExternalLink,
  Receipt,
  AlertCircle,
  Loader2,
  CalendarDays,
  Building2
} from 'lucide-react'

type EventDetailProps = {
  event: {
    id: string
    title: string
    description: string | null
    fee_per_child: number
    platform_fee_percentage: number
    iban: string
    bank_name: string | null
    account_holder: string | null
    event_date: string | null
    status: string
    event_children?: { id: string; child_name: string; parent_email: string | null }[]
    payments?: { 
      id: string
      child_id: string
      payer_email: string
      payer_name: string
      amount: number
      platform_fee: number
      status: string
      paid_at: string | null
      stripe_payment_link: string | null
    }[]
    event_expenses?: { id: string; description: string; amount: number }[]
  }
}

export function EventDetail({ event }: EventDetailProps) {
  const router = useRouter()
  const [newChildName, setNewChildName] = useState('')
  const [newChildEmail, setNewChildEmail] = useState('')
  const [bulkChildren, setBulkChildren] = useState('')
  const [newExpenseDesc, setNewExpenseDesc] = useState('')
  const [newExpenseAmount, setNewExpenseAmount] = useState('')
  const [loading, setLoading] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)

  const children = event.event_children || []
  const payments = event.payments || []
  const expenses = event.event_expenses || []

  const baseFee = event.fee_per_child / 100
  const platformFeeRate = event.platform_fee_percentage / 100
  const totalFeePerChild = baseFee * (1 + platformFeeRate)

  const paidChildren = children.filter(c => 
    payments.some(p => p.child_id === c.id && p.status === 'completed')
  )
  const unpaidChildren = children.filter(c => 
    !payments.some(p => p.child_id === c.id && p.status === 'completed')
  )

  const totalCollected = payments
    .filter(p => p.status === 'completed')
    .reduce((sum, p) => sum + p.amount, 0) / 100

  const totalExpenses = expenses.reduce((sum, e) => sum + e.amount, 0) / 100
  const expectedTotal = children.length * baseFee
  const progress = expectedTotal > 0 ? (totalCollected / expectedTotal) * 100 : 0

  const shareUrl = typeof window !== 'undefined' 
    ? `${window.location.origin}/pay/${event.id}` 
    : `/pay/${event.id}`

  const handleAddChild = async () => {
    if (!newChildName.trim()) return
    setLoading('addChild')
    await addChildToEvent(event.id, newChildName.trim(), newChildEmail.trim() || undefined)
    setNewChildName('')
    setNewChildEmail('')
    setLoading(null)
    router.refresh()
  }

  const handleBulkAdd = async () => {
    if (!bulkChildren.trim()) return
    setLoading('bulkAdd')
    const lines = bulkChildren.split('\n').filter(n => n.trim())
    const childrenData = lines.map(line => {
      const parts = line.split(',').map(p => p.trim())
      return { 
        name: parts[0] || '', 
        email: parts[1] || undefined 
      }
    }).filter(c => c.name)
    await addMultipleChildren(event.id, childrenData)
    setBulkChildren('')
    setLoading(null)
    router.refresh()
  }

  const handleRemoveChild = async (childId: string) => {
    setLoading(`remove-${childId}`)
    await removeChild(childId, event.id)
    setLoading(null)
    router.refresh()
  }

  const handleAddExpense = async () => {
    if (!newExpenseDesc.trim() || !newExpenseAmount) return
    setLoading('addExpense')
    await addExpense(event.id, newExpenseDesc.trim(), parseFloat(newExpenseAmount))
    setNewExpenseDesc('')
    setNewExpenseAmount('')
    setLoading(null)
    router.refresh()
  }

  const handleRemoveExpense = async (expenseId: string) => {
    setLoading(`expense-${expenseId}`)
    await removeExpense(expenseId, event.id)
    setLoading(null)
    router.refresh()
  }

  const handleCopyLink = () => {
    navigator.clipboard.writeText(shareUrl)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const handleStatusChange = async (status: 'active' | 'completed' | 'cancelled') => {
    setLoading('status')
    await updateEventStatus(event.id, status)
    setLoading(null)
    router.refresh()
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold text-foreground">{event.title}</h1>
            <Badge
              variant={event.status === 'active' ? 'default' : event.status === 'completed' ? 'secondary' : 'destructive'}
            >
              {event.status}
            </Badge>
          </div>
          {event.description && (
            <p className="mt-2 text-muted-foreground">{event.description}</p>
          )}
          <div className="mt-2 flex flex-wrap gap-4 text-sm text-muted-foreground">
            {event.event_date && (
              <span className="flex items-center gap-1">
                <CalendarDays className="h-4 w-4" />
                {new Date(event.event_date).toLocaleDateString()}
              </span>
            )}
            <span className="flex items-center gap-1">
              <Euro className="h-4 w-4" />
              {baseFee.toFixed(2)} EUR + {event.platform_fee_percentage}% fee = {totalFeePerChild.toFixed(2)} EUR
            </span>
          </div>
        </div>
        <div className="flex gap-2">
          {event.status === 'active' && (
            <>
              <Button variant="outline" onClick={() => handleStatusChange('completed')} disabled={loading === 'status'}>
                <Check className="mr-2 h-4 w-4" />
                Complete
              </Button>
              <Button variant="destructive" onClick={() => handleStatusChange('cancelled')} disabled={loading === 'status'}>
                <X className="mr-2 h-4 w-4" />
                Cancel
              </Button>
            </>
          )}
        </div>
      </div>

      {/* Share Link */}
      <Card className="border-primary/20 bg-primary/5">
        <CardContent className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-medium text-foreground">Share with parents</p>
            <p className="text-sm text-muted-foreground">{shareUrl}</p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={handleCopyLink}>
              {copied ? <Check className="mr-2 h-4 w-4" /> : <Copy className="mr-2 h-4 w-4" />}
              {copied ? 'Copied!' : 'Copy Link'}
            </Button>
            <Button size="sm" asChild>
              <a href={shareUrl} target="_blank" rel="noopener noreferrer">
                <ExternalLink className="mr-2 h-4 w-4" />
                Open
              </a>
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-4">
        <Card className="bg-card">
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <Users className="h-8 w-8 text-primary" />
              <div>
                <p className="text-2xl font-bold text-card-foreground">{children.length}</p>
                <p className="text-sm text-muted-foreground">Children</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="bg-card">
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <Check className="h-8 w-8 text-green-600" />
              <div>
                <p className="text-2xl font-bold text-card-foreground">{paidChildren.length}</p>
                <p className="text-sm text-muted-foreground">Paid</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="bg-card">
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <AlertCircle className="h-8 w-8 text-amber-500" />
              <div>
                <p className="text-2xl font-bold text-card-foreground">{unpaidChildren.length}</p>
                <p className="text-sm text-muted-foreground">Unpaid</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="bg-card">
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <Euro className="h-8 w-8 text-primary" />
              <div>
                <p className="text-2xl font-bold text-card-foreground">{totalCollected.toFixed(2)}</p>
                <p className="text-sm text-muted-foreground">Collected EUR</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Progress */}
      <Card className="bg-card">
        <CardHeader className="pb-2">
          <CardTitle className="text-base text-card-foreground">Funding Progress</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            <Progress value={progress} className="h-3" />
            <div className="flex justify-between text-sm text-muted-foreground">
              <span>{totalCollected.toFixed(2)} EUR collected</span>
              <span>{expectedTotal.toFixed(2)} EUR goal</span>
            </div>
          </div>
        </CardContent>
      </Card>

      <Tabs defaultValue="children" className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="children">Children ({children.length})</TabsTrigger>
          <TabsTrigger value="payments">Payments ({payments.length})</TabsTrigger>
          <TabsTrigger value="expenses">Expenses ({expenses.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="children" className="mt-4 space-y-4">
          {/* Add Child Form */}
          <Card className="bg-card">
            <CardHeader>
              <CardTitle className="text-base text-card-foreground">Add Children</CardTitle>
              <CardDescription>Add children with their parent&apos;s email. Parents will only see children linked to their email.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
                <Input
                  placeholder="Child name *"
                  value={newChildName}
                  onChange={(e) => setNewChildName(e.target.value)}
                />
                <Input
                  type="email"
                  placeholder="Parent email *"
                  value={newChildEmail}
                  onChange={(e) => setNewChildEmail(e.target.value)}
                />
                <Button 
                  onClick={handleAddChild} 
                  disabled={loading === 'addChild' || !newChildName.trim() || !newChildEmail.trim()}
                >
                  {loading === 'addChild' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
                </Button>
              </div>
              <p className="text-xs text-muted-foreground">
                Parent email is required so parents can find and pay for their child
              </p>
              <div className="border-t border-border pt-4">
                <p className="mb-2 text-sm font-medium text-foreground">Bulk Add (format: Child Name, parent@email.com)</p>
                <textarea
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                  rows={4}
                  placeholder="Emma Johnson, emma.parent@email.com&#10;Liam Smith, liam.parent@email.com&#10;Olivia Williams, olivia.parent@email.com"
                  value={bulkChildren}
                  onChange={(e) => setBulkChildren(e.target.value)}
                />
                <Button 
                  variant="outline" 
                  className="mt-2 bg-transparent" 
                  onClick={handleBulkAdd}
                  disabled={loading === 'bulkAdd' || !bulkChildren.trim()}
                >
                  {loading === 'bulkAdd' ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Plus className="mr-2 h-4 w-4" />}
                  Add All
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Unpaid Children */}
          {unpaidChildren.length > 0 && (
            <Card className="border-amber-200 bg-amber-50">
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2 text-base text-amber-800">
                  <AlertCircle className="h-5 w-5" />
                  Awaiting Payment ({unpaidChildren.length})
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {unpaidChildren.map((child) => (
                    <div key={child.id} className="flex items-center justify-between rounded-lg bg-background p-3">
                      <div>
                        <p className="font-medium text-foreground">{child.child_name}</p>
                        {child.parent_email && (
                          <p className="text-sm text-muted-foreground">{child.parent_email}</p>
                        )}
                      </div>
                      <Button 
                        variant="ghost" 
                        size="sm"
                        onClick={() => handleRemoveChild(child.id)}
                        disabled={loading === `remove-${child.id}`}
                      >
                        {loading === `remove-${child.id}` ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Trash2 className="h-4 w-4 text-destructive" />
                        )}
                      </Button>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Paid Children */}
          {paidChildren.length > 0 && (
            <Card className="border-green-200 bg-green-50">
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2 text-base text-green-800">
                  <Check className="h-5 w-5" />
                  Paid ({paidChildren.length})
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {paidChildren.map((child) => {
                    const payment = payments.find(p => p.child_id === child.id && p.status === 'completed')
                    return (
                      <div key={child.id} className="flex items-center justify-between rounded-lg bg-background p-3">
                        <div>
                          <p className="font-medium text-foreground">{child.child_name}</p>
                          {payment && (
                            <p className="text-sm text-muted-foreground">
                              Paid by {payment.payer_name} on {new Date(payment.paid_at!).toLocaleDateString()}
                            </p>
                          )}
                        </div>
                        <Badge variant="secondary" className="bg-green-100 text-green-800">Paid</Badge>
                      </div>
                    )
                  })}
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="payments" className="mt-4">
          <Card className="bg-card">
            <CardHeader>
              <CardTitle className="text-base text-card-foreground">Payment History</CardTitle>
            </CardHeader>
            <CardContent>
              {payments.length === 0 ? (
                <p className="text-center text-muted-foreground">No payments yet</p>
              ) : (
                <div className="space-y-2">
                  {payments.map((payment) => {
                    const child = children.find(c => c.id === payment.child_id)
                    return (
                      <div key={payment.id} className="flex items-center justify-between rounded-lg border border-border p-3">
                        <div>
                          <p className="font-medium text-foreground">{child?.child_name || 'Unknown'}</p>
                          <p className="text-sm text-muted-foreground">
                            {payment.payer_name} ({payment.payer_email})
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="font-medium text-foreground">{(payment.amount / 100).toFixed(2)} EUR</p>
                          <Badge variant={payment.status === 'completed' ? 'default' : 'secondary'}>
                            {payment.status}
                          </Badge>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="expenses" className="mt-4 space-y-4">
          <Card className="bg-card">
            <CardHeader>
              <CardTitle className="text-base text-card-foreground">Add Expense</CardTitle>
              <CardDescription>Track event expenses for transparency</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex gap-2">
                <Input
                  placeholder="Description (e.g., Bus rental)"
                  value={newExpenseDesc}
                  onChange={(e) => setNewExpenseDesc(e.target.value)}
                  className="flex-1"
                />
                <Input
                  type="number"
                  step="0.01"
                  placeholder="Amount"
                  value={newExpenseAmount}
                  onChange={(e) => setNewExpenseAmount(e.target.value)}
                  className="w-32"
                />
                <Button 
                  onClick={handleAddExpense} 
                  disabled={loading === 'addExpense' || !newExpenseDesc.trim() || !newExpenseAmount}
                >
                  {loading === 'addExpense' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-card">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base text-card-foreground">
                <Receipt className="h-5 w-5" />
                Expenses ({expenses.length})
              </CardTitle>
            </CardHeader>
            <CardContent>
              {expenses.length === 0 ? (
                <p className="text-center text-muted-foreground">No expenses recorded</p>
              ) : (
                <div className="space-y-2">
                  {expenses.map((expense) => (
                    <div key={expense.id} className="flex items-center justify-between rounded-lg border border-border p-3">
                      <p className="font-medium text-foreground">{expense.description}</p>
                      <div className="flex items-center gap-3">
                        <span className="font-medium text-foreground">{(expense.amount / 100).toFixed(2)} EUR</span>
                        <Button 
                          variant="ghost" 
                          size="sm"
                          onClick={() => handleRemoveExpense(expense.id)}
                          disabled={loading === `expense-${expense.id}`}
                        >
                          {loading === `expense-${expense.id}` ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <Trash2 className="h-4 w-4 text-destructive" />
                          )}
                        </Button>
                      </div>
                    </div>
                  ))}
                  <div className="mt-4 flex justify-between border-t border-border pt-4">
                    <span className="font-medium text-foreground">Total Expenses</span>
                    <span className="font-bold text-foreground">{totalExpenses.toFixed(2)} EUR</span>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Budget Summary */}
          <Card className="bg-card">
            <CardHeader>
              <CardTitle className="text-base text-card-foreground">Budget Summary</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Expected Income</span>
                  <span className="font-medium text-foreground">{expectedTotal.toFixed(2)} EUR</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Collected</span>
                  <span className="font-medium text-green-600">{totalCollected.toFixed(2)} EUR</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Total Expenses</span>
                  <span className="font-medium text-foreground">-{totalExpenses.toFixed(2)} EUR</span>
                </div>
                <div className="flex justify-between border-t border-border pt-2">
                  <span className="font-medium text-foreground">Balance</span>
                  <span className={`font-bold ${totalCollected - totalExpenses >= 0 ? 'text-green-600' : 'text-destructive'}`}>
                    {(totalCollected - totalExpenses).toFixed(2)} EUR
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Bank Details */}
      <Card className="bg-card">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base text-card-foreground">
            <Building2 className="h-5 w-5" />
            Bank Account
          </CardTitle>
          <CardDescription>Funds will be transferred to this account</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-2 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Account Holder</span>
              <span className="font-medium text-foreground">{event.account_holder}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">IBAN</span>
              <span className="font-mono text-foreground">{event.iban}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Bank</span>
              <span className="font-medium text-foreground">{event.bank_name}</span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
