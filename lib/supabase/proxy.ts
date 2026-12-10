import { createServerClient } from "@supabase/ssr"
import { NextResponse, type NextRequest } from "next/server"

import { getSupabasePublicEnv } from "@/lib/supabase/env"

function redirectWithSession(source: NextResponse, url: URL) {
  const redirectResponse = NextResponse.redirect(url)

  source.headers.getSetCookie().forEach((cookie) => {
    redirectResponse.headers.append("set-cookie", cookie)
  })

  for (const header of ["cache-control", "expires", "pragma"]) {
    const value = source.headers.get(header)
    if (value) {
      redirectResponse.headers.set(header, value)
    }
  }

  return redirectResponse
}

export async function updateSession(request: NextRequest) {
  const env = getSupabasePublicEnv()
  if (!env) {
    return NextResponse.next({ request })
  }

  let supabaseResponse = NextResponse.next({ request })

  const supabase = createServerClient(env.url, env.key, {
    cookies: {
      getAll() {
        return request.cookies.getAll()
      },
      setAll(cookiesToSet, headers) {
        cookiesToSet.forEach(({ name, value }) => {
          request.cookies.set(name, value)
        })
        supabaseResponse = NextResponse.next({ request })
        cookiesToSet.forEach(({ name, value, options }) => {
          supabaseResponse.cookies.set(name, value, options)
        })
        Object.entries(headers).forEach(([key, value]) => {
          supabaseResponse.headers.set(key, value)
        })
      },
    },
  })

  const { data } = await supabase.auth.getUser()
  const user = data.user
  const path = request.nextUrl.pathname

  if (!user && path !== "/login") {
    return redirectWithSession(supabaseResponse, new URL("/login", request.url))
  }

  if (user && path === "/login") {
    return redirectWithSession(supabaseResponse, new URL("/", request.url))
  }

  return supabaseResponse
}
