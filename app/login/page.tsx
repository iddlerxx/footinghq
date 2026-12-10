import { redirect } from "next/navigation"
import { Suspense } from "react"

import { LoginForm } from "@/app/login/login-form"
import { getSupabasePublicEnv } from "@/lib/supabase/env"
import { createClient } from "@/lib/supabase/server"

export default function LoginPage() {
  return (
    <main className="flex flex-1 items-center justify-center px-6 py-16">
      <section className="w-full max-w-md rounded-2xl border border-black/10 bg-white p-8 dark:border-white/10 dark:bg-black">
        <p className="text-sm font-medium text-zinc-500">FootingHQ</p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight">Log in</h1>
        <p className="mt-2 text-sm leading-6 text-zinc-600 dark:text-zinc-400">
          Staff sign-in for site visits and quotes.
        </p>
        <Suspense
          fallback={
            <p className="mt-8 text-sm leading-6 text-zinc-600 dark:text-zinc-400">
              Checking your session…
            </p>
          }
        >
          <LoginSession />
        </Suspense>
      </section>
    </main>
  )
}

async function LoginSession() {
  if (!getSupabasePublicEnv()) {
    return (
      <p className="mt-8 text-sm leading-6 text-zinc-600 dark:text-zinc-400">
        Add your Supabase URL and publishable key to .env.local, then restart
        the dev server.
      </p>
    )
  }

  const supabase = await createClient()
  const { data } = await supabase.auth.getUser()

  if (data.user) {
    redirect("/")
  }

  return (
    <div className="mt-8">
      <LoginForm />
    </div>
  )
}
