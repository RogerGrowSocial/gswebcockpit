'use server'

import { redirect } from 'next/navigation'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'
import { safeNextPath } from '@/lib/auth'

const schema = z.object({
  email: z.string().trim().email().max(254),
  password: z.string().min(1).max(200),
  next: z.string().optional(),
})

export type LoginState = { error?: string }

export async function login(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const parsed = schema.safeParse(Object.fromEntries(formData))
  if (!parsed.success) return { error: 'Vul een geldig e-mailadres en wachtwoord in.' }

  const supabase = await createClient()
  const { error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  })

  if (error) {
    if (error.code === 'email_not_confirmed') {
      return { error: 'Bevestig eerst je e-mailadres via de link in je inbox.' }
    }
    if (error.status === 429) {
      return { error: 'Te veel pogingen. Probeer het over enkele minuten opnieuw.' }
    }
    if (error.code === 'invalid_credentials') {
      return { error: 'Onjuist e-mailadres of wachtwoord.' }
    }
    console.error('[auth] login failed', error.code, error.status)
    return { error: 'Inloggen is onverwacht mislukt. Probeer het later opnieuw.' }
  }

  redirect(safeNextPath(parsed.data.next))
}

export async function logout() {
  const supabase = await createClient()
  await supabase.auth.signOut()
  redirect('/login')
}
