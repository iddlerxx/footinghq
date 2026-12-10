"use server"

import { revalidatePath } from "next/cache"
import { cookies } from "next/headers"
import { redirect } from "next/navigation"

import { createClient } from "@/lib/supabase/server"

export async function sendToXero(formData: FormData) {
  const supabase = await createClient()
  const { data } = await supabase.auth.getUser()
  if (!data.user) {
    redirect("/login")
  }

  const store = await cookies()
  const token = store.get("xero_token")?.value
  const tenant = store.get("xero_tenant")?.value
  if (!token || !tenant) {
    redirect("/?xero=expired")
  }

  const { data: quote } = await supabase
    .from("site_quotes")
    .select("id, customer_name, address, length_m, height_m, subtotal_cents, xero_invoice_id")
    .eq("id", String(formData.get("quote_id")))
    .single()

  if (!quote || quote.xero_invoice_id) {
    redirect("/")
  }

  const response = await fetch("https://api.xero.com/api.xro/2.0/Invoices", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "xero-tenant-id": tenant,
      "Content-Type": "application/json",
      Accept: "application/json",
      "Idempotency-Key": quote.id,
    },
    body: JSON.stringify({
      Invoices: [
        {
          Type: "ACCREC",
          Status: "DRAFT",
          Contact: { Name: quote.customer_name },
          LineAmountTypes: "Exclusive",
          Reference: `FootingHQ ${quote.id.slice(0, 8)}`,
          LineItems: [
            {
              Description: `Retaining wall ${quote.length_m} m x ${quote.height_m} m at ${quote.address}`,
              Quantity: 1,
              UnitAmount: quote.subtotal_cents / 100,
              AccountCode: "200",
              TaxType: "OUTPUT",
            },
          ],
        },
      ],
    }),
  })

  if (!response.ok) {
    console.error("Xero invoice error", response.status, await response.text())
    redirect("/?xero=senderror")
  }

  const invoice = (await response.json()).Invoices[0]

  const { error } = await supabase
    .from("site_quotes")
    .update({ xero_invoice_id: invoice.InvoiceID, xero_invoice_number: invoice.InvoiceNumber })
    .eq("id", quote.id)

  if (error) {
    console.error(error)
    redirect("/?xero=senderror")
  }

  revalidatePath("/")
  redirect("/?xero=sent")
}