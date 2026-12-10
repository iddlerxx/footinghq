"use server"

import { redirect } from "next/navigation"

import { getSupabasePublicEnv } from "@/lib/supabase/env"
import { createClient } from "@/lib/supabase/server"

export type LoginState = {
  error?: string
}

function loginErrorMessage(message: string) {
  const normalized = message.toLowerCase()

  if (
    normalized.includes("invalid login credentials") ||
    normalized.includes("invalid email or password")
  ) {
    return "Email or password is incorrect."
  }

  if (normalized.includes("email not confirmed")) {
    return "This email is not confirmed yet. In Supabase, turn Confirm email off, then try again."
  }

  return "Could not sign in. Check the URL and publishable key in .env.local, then restart the dev server."
}

export async function login(
  _state: LoginState,
  formData: FormData,
): Promise<LoginState> {
  if (!getSupabasePublicEnv()) {
    return {
      error:
        "Add your Supabase URL and publishable key to .env.local, then restart the dev server.",
    }
  }

  const email = String(formData.get("email") ?? "").trim()
  const password = String(formData.get("password") ?? "")

  if (!email || !password) {
    return { error: "Enter your email and password." }
  }

  const supabase = await createClient()
  const { error } = await supabase.auth.signInWithPassword({ email, password })

  if (error) {
    return { error: loginErrorMessage(error.message) }
  }

  redirect("/")
}

export async function logout() {
  if (getSupabasePublicEnv()) {
    const supabase = await createClient()
    await supabase.auth.signOut()
  }

  redirect("/login")
}
