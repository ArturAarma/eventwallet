'use server'

import { createClient } from '@supabase/supabase-js'
import { revalidatePath } from 'next/cache'
import type { Event, EventChild, EventExpense, Payment } from '@/lib/database.types'
import { getCurrentUser } from './auth'

// Create a simple Supabase client for data operations
function getSupabaseClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  )
}

export async function createEvent(data: {
  title: string
  description: string
  fee_per_child: number
  iban: string
  bank_name: string
  account_holder: string
  event_date: string
}) {
  const supabase = getSupabaseClient()
  const user = await getCurrentUser()
  
  if (!user) {
    return { error: 'Not authenticated' }
  }

  const { data: event, error } = await supabase
    .from('events')
    .insert({
      organizer_id: user.id,
      title: data.title,
      description: data.description,
      fee_per_child: Math.round(data.fee_per_child * 100),
      platform_fee_percentage: 5,
      iban: data.iban,
      bank_name: data.bank_name,
      account_holder: data.account_holder,
      event_date: data.event_date || null,
      status: 'active'
    })
    .select()
    .single()

  if (error) {
    return { error: error.message }
  }

  revalidatePath('/dashboard')
  return { data: event }
}

export async function getMyEvents() {
  const supabase = getSupabaseClient()
  const user = await getCurrentUser()
  
  if (!user) {
    return { error: 'Not authenticated', data: [] }
  }

  const { data: events, error } = await supabase
    .from('events')
    .select(`
      *,
      event_children (id, child_name, parent_email),
      payments (id, status, amount, platform_fee)
    `)
    .eq('organizer_id', user.id)
    .order('created_at', { ascending: false })

  if (error) {
    return { error: error.message, data: [] }
  }

  return { data: events || [] }
}

export async function getEvent(eventId: string) {
  const supabase = getSupabaseClient()
  
  const { data: event, error } = await supabase
    .from('events')
    .select(`
      *,
      profiles:organizer_id (id, email, full_name),
      event_children (id, child_name, parent_email, created_at),
      payments (id, child_id, payer_email, payer_name, amount, platform_fee, status, paid_at, stripe_payment_link_id),
      event_expenses (id, description, amount, created_at)
    `)
    .eq('id', eventId)
    .single()

  if (error) {
    return { error: error.message, data: null }
  }

  return { data: event }
}

export async function addChildToEvent(eventId: string, childName: string, parentEmail?: string) {
  const supabase = getSupabaseClient()
  const user = await getCurrentUser()
  
  if (!user) {
    return { error: 'Not authenticated' }
  }

  const { data: child, error } = await supabase
    .from('event_children')
    .insert({
      event_id: eventId,
      child_name: childName,
      parent_email: parentEmail || null
    })
    .select()
    .single()

  if (error) {
    return { error: error.message }
  }

  revalidatePath(`/events/${eventId}`)
  return { data: child }
}

export async function addMultipleChildren(eventId: string, children: { name: string; email?: string }[]) {
  const supabase = getSupabaseClient()
  const user = await getCurrentUser()
  
  if (!user) {
    return { error: 'Not authenticated' }
  }

  const childrenData = children.map(c => ({
    event_id: eventId,
    child_name: c.name,
    parent_email: c.email || null
  }))

  const { data, error } = await supabase
    .from('event_children')
    .insert(childrenData)
    .select()

  if (error) {
    return { error: error.message }
  }

  revalidatePath(`/events/${eventId}`)
  return { data }
}

export async function removeChild(childId: string, eventId: string) {
  const supabase = getSupabaseClient()
  
  const { error } = await supabase
    .from('event_children')
    .delete()
    .eq('id', childId)

  if (error) {
    return { error: error.message }
  }

  revalidatePath(`/events/${eventId}`)
  return { success: true }
}

export async function addExpense(eventId: string, description: string, amount: number) {
  const supabase = getSupabaseClient()
  const user = await getCurrentUser()
  
  if (!user) {
    return { error: 'Not authenticated' }
  }

  const { data: expense, error } = await supabase
    .from('event_expenses')
    .insert({
      event_id: eventId,
      description,
      amount: Math.round(amount * 100)
    })
    .select()
    .single()

  if (error) {
    return { error: error.message }
  }

  revalidatePath(`/events/${eventId}`)
  return { data: expense }
}

export async function removeExpense(expenseId: string, eventId: string) {
  const supabase = getSupabaseClient()
  
  const { error } = await supabase
    .from('event_expenses')
    .delete()
    .eq('id', expenseId)

  if (error) {
    return { error: error.message }
  }

  revalidatePath(`/events/${eventId}`)
  return { success: true }
}

export async function updateEventStatus(eventId: string, status: 'active' | 'completed' | 'cancelled') {
  const supabase = getSupabaseClient()
  
  const { error } = await supabase
    .from('events')
    .update({ status, updated_at: new Date().toISOString() })
    .eq('id', eventId)

  if (error) {
    return { error: error.message }
  }

  revalidatePath(`/events/${eventId}`)
  revalidatePath('/dashboard')
  return { success: true }
}

export async function getAllPublicEvents() {
  const supabase = getSupabaseClient()
  
  const { data: events, error } = await supabase
    .from('events')
    .select(`
      id, title, description, fee_per_child, platform_fee_percentage, event_date, status, created_at,
      profiles:organizer_id (full_name, email),
      event_children (id, child_name)
    `)
    .eq('status', 'active')
    .order('created_at', { ascending: false })

  if (error) {
    return { error: error.message, data: [] }
  }

  return { data: events || [] }
}

export async function getPublicEvent(eventId: string) {
  const supabase = getSupabaseClient()
  
  const { data: event, error } = await supabase
    .from('events')
    .select(`
      id, title, description, fee_per_child, platform_fee_percentage, event_date, status, iban, bank_name, account_holder,
      profiles:organizer_id (full_name, email),
      event_children (id, child_name, parent_email)
    `)
    .eq('id', eventId)
    .single()

  if (error) {
    return { error: error.message, data: null }
  }

  return { data: event }
}
