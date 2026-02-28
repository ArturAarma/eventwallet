'use server'

import { createClient } from '@supabase/supabase-js'
import { revalidatePath } from 'next/cache'
import Stripe from 'stripe'

// Create a simple Supabase client for data operations
function getSupabaseClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  )
}

// Create Stripe client on demand
function getStripe() {
  return new Stripe(process.env.STRIPE_SECRET_KEY!, {
    apiVersion: '2025-01-27.acacia'
  })
}

export async function createPaymentForChild(
  eventId: string,
  childId: string,
  payerEmail: string,
  payerName: string
) {
  const supabase = getSupabaseClient()
  const stripe = getStripe()

  // Get event details
  const { data: event, error: eventError } = await supabase
    .from('events')
    .select('*, event_children(*)')
    .eq('id', eventId)
    .single()

  if (eventError || !event) {
    return { error: 'Event not found' }
  }

  // Get child details
  const { data: child, error: childError } = await supabase
    .from('event_children')
    .select('*')
    .eq('id', childId)
    .single()

  if (childError || !child) {
    return { error: 'Child not found' }
  }

  // Check if payment already exists
  const { data: existingPayment } = await supabase
    .from('payments')
    .select('*')
    .eq('event_id', eventId)
    .eq('child_id', childId)
    .eq('status', 'completed')
    .single()

  if (existingPayment) {
    return { error: 'Payment already completed for this child' }
  }

  // Calculate fees
  const baseFee = event.fee_per_child
  const platformFee = Math.round(baseFee * (event.platform_fee_percentage / 100))
  const totalAmount = baseFee + platformFee

  try {
    // Create Stripe product
    const product = await stripe.products.create({
      name: `${event.title} - ${child.child_name}`,
      description: `School trip payment for ${child.child_name}`
    })

    // Create Stripe price
    const price = await stripe.prices.create({
      product: product.id,
      unit_amount: totalAmount,
      currency: 'eur'
    })

    // Create Stripe payment link
    const paymentLink = await stripe.paymentLinks.create({
      line_items: [{ price: price.id, quantity: 1 }],
      metadata: {
        event_id: eventId,
        child_id: childId,
        payer_email: payerEmail,
        payer_name: payerName
      },
      after_completion: {
        type: 'redirect',
        redirect: {
          url: `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/pay/${eventId}/success?child=${childId}`
        }
      }
    })

    // Create payment record
    const { data: payment, error: paymentError } = await supabase
      .from('payments')
      .insert({
        event_id: eventId,
        child_id: childId,
        payer_email: payerEmail,
        payer_name: payerName,
        amount: baseFee,
        platform_fee: platformFee,
        stripe_payment_link_id: paymentLink.url,
        status: 'pending'
      })
      .select()
      .single()

    if (paymentError) {
      return { error: paymentError.message }
    }

    return { data: { payment, paymentLink: paymentLink.url } }
  } catch (err) {
    console.error('Stripe error:', err)
    return { error: 'Failed to create payment link' }
  }
}

export async function markPaymentComplete(paymentId: string, eventId: string) {
  const supabase = getSupabaseClient()

  const { error } = await supabase
    .from('payments')
    .update({
      status: 'completed',
      paid_at: new Date().toISOString()
    })
    .eq('id', paymentId)

  if (error) {
    return { error: error.message }
  }

  revalidatePath(`/events/${eventId}`)
  return { success: true }
}

export async function getPaymentsByEvent(eventId: string) {
  const supabase = getSupabaseClient()

  const { data: payments, error } = await supabase
    .from('payments')
    .select(`
      *,
      event_children (child_name)
    `)
    .eq('event_id', eventId)
    .order('created_at', { ascending: false })

  if (error) {
    return { error: error.message, data: [] }
  }

  return { data: payments || [] }
}

export async function completePaymentByChild(eventId: string, childId: string) {
  const supabase = getSupabaseClient()

  const { data: payment, error: findError } = await supabase
    .from('payments')
    .select('*')
    .eq('event_id', eventId)
    .eq('child_id', childId)
    .eq('status', 'pending')
    .single()

  if (findError || !payment) {
    return { error: 'Payment not found' }
  }

  const { error } = await supabase
    .from('payments')
    .update({
      status: 'completed',
      paid_at: new Date().toISOString()
    })
    .eq('id', payment.id)

  if (error) {
    return { error: error.message }
  }

  revalidatePath(`/events/${eventId}`)
  revalidatePath(`/pay/${eventId}`)
  return { success: true }
}
