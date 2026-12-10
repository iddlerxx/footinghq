import { NextResponse } from "next/server"

export async function GET() {
  const state = crypto.randomUUID()

  const url = new URL("https://login.xero.com/identity/connect/authorize")
  url.searchParams.set("response_type", "code")
  url.searchParams.set("client_id", process.env.XERO_CLIENT_ID!)
  url.searchParams.set("redirect_uri", process.env.XERO_REDIRECT_URI!)
  url.searchParams.set("scope", "accounting.invoices accounting.contacts")
  url.searchParams.set("state", state)

  const response = NextResponse.redirect(url)
  response.cookies.set("xero_state", state, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 600,
  })
  return response
}
