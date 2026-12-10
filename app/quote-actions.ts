"use server"

import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"

import { createClient } from "@/lib/supabase/server"

export async function saveQuote(formData: FormData) {
  const supabase = await createClient()
  const { data } = await supabase.auth.getUser()

  if (!data.user) {
    redirect("/login")
  }

  const customer_name = String(formData.get("customer_name") ?? "").trim()
  const address = String(formData.get("address") ?? "").trim()
  const length_m = Number(formData.get("length_m"))
  const height_m = Number(formData.get("height_m"))

  const lengthOk = length_m > 0 && length_m <= 1000
  const heightOk = height_m > 0 && height_m <= 6

  if (!customer_name || !address || !lengthOk || !heightOk) {
    redirect("/?error=invalid")
  }

  const { error } = await supabase
    .from("site_quotes")
    .insert({ customer_name, address, length_m, height_m })

  if (error) {
    console.error(error)
    redirect("/?error=save")
  }

  revalidatePath("/")
  redirect("/")
}