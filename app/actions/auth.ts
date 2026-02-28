'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { cookies } from 'next/headers'
import { createClient } from '@supabase/supabase-js'
import { TEST_USERS, type TestUserKey } from '@/lib/test-users'

// Create a simple Supabase client for data operations only (no auth)
function getSupabaseClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  )
}

// Simple cookie-based auth for MVP demo (bypasses Supabase auth)
export async function signInAsTestUser(userKey: TestUserKey) {
  const user = TEST_USERS[userKey]
  const supabase = getSupabaseClient()
  
  // Ensure profile exists in database
  await supabase.from('profiles').upsert({
    id: user.id,
    email: user.email,
    full_name: user.name,
    role: user.role
  }, { onConflict: 'id' })

  // Set session cookie
  const cookieStore = await cookies()
  cookieStore.set('demo_user', JSON.stringify({
    id: user.id,
    email: user.email,
    full_name: user.name,
    role: user.role
  }), {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 60 * 60 * 24 * 7 // 7 days
  })

  revalidatePath('/', 'layout')
  return { success: true, role: user.role }
}

export async function signOut() {
  const cookieStore = await cookies()
  cookieStore.delete('demo_user')
  revalidatePath('/', 'layout')
  redirect('/')
}

export async function getCurrentUser() {
  const cookieStore = await cookies()
  const userCookie = cookieStore.get('demo_user')?.value
  
  if (!userCookie) {
    return null
  }

  try {
    return JSON.parse(userCookie)
  } catch {
    return null
  }
}
