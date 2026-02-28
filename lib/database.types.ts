export type Profile = {
  id: string
  email: string
  full_name: string | null
  role: 'organizer' | 'parent'
  created_at: string
}

export type Event = {
  id: string
  organizer_id: string
  title: string
  description: string | null
  fee_per_child: number
  platform_fee_percentage: number
  iban: string
  bank_name: string | null
  account_holder: string | null
  event_date: string | null
  status: 'active' | 'completed' | 'cancelled'
  created_at: string
  updated_at: string
}

export type EventChild = {
  id: string
  event_id: string
  child_name: string
  parent_email: string | null
  created_at: string
}

export type Payment = {
  id: string
  event_id: string
  child_id: string
  payer_id: string | null
  payer_email: string
  payer_name: string
  amount: number
  platform_fee: number
  stripe_payment_link: string | null
  stripe_session_id: string | null
  status: 'pending' | 'completed' | 'failed' | 'refunded'
  paid_at: string | null
  created_at: string
}

export type EventExpense = {
  id: string
  event_id: string
  description: string
  amount: number
  created_at: string
}

export type EventWithDetails = Event & {
  organizer?: Profile
  children?: EventChild[]
  payments?: Payment[]
  expenses?: EventExpense[]
  total_collected?: number
  total_expected?: number
  total_expenses?: number
  paid_count?: number
  unpaid_count?: number
}

export type ChildWithPayment = EventChild & {
  payment?: Payment | null
}
