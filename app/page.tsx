import { cookies } from "next/headers"
import { connection } from "next/server"
import { redirect } from "next/navigation"
import { Suspense } from "react"

import { logout } from "@/app/login/actions"
import { saveQuote } from "@/app/quote-actions"
import { sendToXero } from "@/app/xero-actions"
import { getSupabasePublicEnv } from "@/lib/supabase/env"
import { createClient } from "@/lib/supabase/server"

type Search = Promise<{ error?: string; xero?: string }>

const money = new Intl.NumberFormat("en-AU", { style: "currency", currency: "AUD" })
const field = "h-11 w-full rounded-lg border border-black/15 bg-transparent px-3 dark:border-white/20"
const card = "rounded-2xl border border-black/10 bg-white p-6 dark:border-white/10 dark:bg-black"
const outline = "rounded-full border border-black/15 px-4 py-2 text-sm dark:border-white/20"

const xeroMessages: Record<string, string> = {
  connected: "Xero connected.",
  sent: "Draft invoice created in Xero.",
  expired: "Xero connection expired. Connect again.",
  failed: "Could not connect to Xero. Try again.",
  nodemo: "Please choose the Demo Company when connecting.",
  senderror: "Could not send the invoice. Check the PowerShell window.",
}

export default function Home({ searchParams }: { searchParams: Search }) {
  return (
    <main className="mx-auto w-full max-w-xl px-4 py-8">
      <p className="mb-4 rounded-lg bg-amber-200 px-3 py-2 text-sm font-medium text-black">
        Demo app. Made-up business, customers and prices.
      </p>
      <Suspense fallback={<p>Loading…</p>}>
        <SignedInHome searchParams={searchParams} />
      </Suspense>
    </main>
  )
}

async function SignedInHome({ searchParams }: { searchParams: Search }) {
  if (!getSupabasePublicEnv()) {
    redirect("/login")
  }

  await connection()

  const supabase = await createClient()
  const { data } = await supabase.auth.getUser()

  if (!data.user) {
    redirect("/login")
  }

  const { error, xero } = await searchParams
  const xeroConnected = (await cookies()).has("xero_token")
  const { data: quotes, error: loadError } = await supabase
    .from("site_quotes")
    .select("id, customer_name, address, length_m, height_m, subtotal_cents, gst_cents, total_cents, xero_invoice_number, xero_invoice_id")
    .order("created_at", { ascending: false })

  return (
    <div className="space-y-6">
      <header className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">FootingHQ</h1>
          <p className="text-sm text-zinc-500">{data.user.email}</p>
        </div>
        <form action={logout}>
          <button type="submit" className={outline}>Log out</button>
        </form>
      </header>

      <div className="flex items-center justify-between gap-4">
        <p className="text-sm text-zinc-500">
          {(xero && xeroMessages[xero]) || (xeroConnected ? "Xero connected." : "Xero not connected.")}
        </p>
        {!xeroConnected && (
          // A plain link on purpose: this leaves the app to visit Xero.
          // eslint-disable-next-line @next/next/no-html-link-for-pages
          <a href="/api/xero/connect" className={outline}>Connect Xero</a>
        )}
      </div>

      <form action={saveQuote} className={`${card} space-y-4`}>
        <h2 className="text-lg font-semibold">New site visit</h2>
        {error && (
          <p className="text-sm text-red-500">
            {error === "invalid" ? "Check the fields. Length up to 1000 m, height up to 6 m." : "Could not save. Try again."}
          </p>
        )}
        <label className="block text-sm">
          Customer name
          <input name="customer_name" required className={field} />
        </label>
        <label className="block text-sm">
          Address
          <input name="address" required className={field} />
        </label>
        <div className="grid grid-cols-2 gap-4">
          <label className="block text-sm">
            Wall length (m)
            <input name="length_m" type="number" step="0.01" min="0.01" max="1000" required className={field} />
          </label>
          <label className="block text-sm">
            Wall height (m)
            <input name="height_m" type="number" step="0.01" min="0.01" max="6" required className={field} />
          </label>
        </div>
        <button type="submit" className="h-11 w-full rounded-full bg-black font-medium text-white dark:bg-white dark:text-black">
          Save and quote
        </button>
      </form>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Saved quotes</h2>
        {loadError && <p className="text-sm text-red-500">Could not load quotes.</p>}
        {!loadError && quotes?.length === 0 && <p className="text-sm text-zinc-500">No quotes yet.</p>}
        {quotes?.map((q) => (
          <article key={q.id} className={card}>
            <p className="font-medium">{q.customer_name}</p>
            <p className="text-sm text-zinc-500">
              {q.address} · {q.length_m} m x {q.height_m} m
            </p>
            <p className="mt-3 text-sm">
              {money.format(q.subtotal_cents / 100)} + {money.format(q.gst_cents / 100)} GST
            </p>
            <p className="text-xl font-semibold">{money.format(q.total_cents / 100)}</p>
            {q.xero_invoice_id ? (
              <p className="mt-3 text-sm text-green-500">In Xero as draft {q.xero_invoice_number}</p>
            ) : (
              xeroConnected && (
                <form action={sendToXero} className="mt-3">
                  <input type="hidden" name="quote_id" value={q.id} />
                  <button type="submit" className={outline}>Send to Xero</button>
                </form>
              )
            )}
          </article>
        ))}
      </section>
    </div>
  )
}