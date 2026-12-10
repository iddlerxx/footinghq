import { cookies } from "next/headers"
import { NextRequest, NextResponse } from "next/server"

export async function GET(request: NextRequest) {
  const done = (result: string) => NextResponse.redirect(new URL(`/?xero=${result}`, request.url))

  const code = request.nextUrl.searchParams.get("code")
  const state = request.nextUrl.searchParams.get("state")
  const saved = (await cookies()).get("xero_state")?.value

  if (!code || !state || state !== saved) {
    return done("failed")
  }

  const basic = Buffer.from(
    `${process.env.XERO_CLIENT_ID}:${process.env.XERO_CLIENT_SECRET}`,
  ).toString("base64")

  const tokenResponse = await fetch("https://identity.xero.com/connect/token", {
    method: "POST",
    headers: {
      Authorization: `Basic ${basic}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({
      grant_type: "authorization_code",
      code,
      redirect_uri: process.env.XERO_REDIRECT_URI!,
    }),
  })

  if (!tokenResponse.ok) {
    console.error("Xero token error", await tokenResponse.text())
    return done("failed")
  }

  const token = await tokenResponse.json()

  const connectionsResponse = await fetch("https://api.xero.com/connections", {
    headers: { Authorization: `Bearer ${token.access_token}` },
  })
  const connections: { tenantId: string; tenantName: string }[] = connectionsResponse.ok
    ? await connectionsResponse.json()
    : []

  // Safety: this demo may only write to Xero's practice company.
  const demo = connections.find((c) => c.tenantName.startsWith("Demo Company"))
  if (!demo) {
    return done("nodemo")
  }

  const options = {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: token.expires_in - 60,
  }
  const response = done("connected")
  response.cookies.set("xero_token", token.access_token, options)
  response.cookies.set("xero_tenant", demo.tenantId, options)
  response.cookies.delete("xero_state")
  return response
}