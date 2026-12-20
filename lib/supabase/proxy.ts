import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { hasApprovedAccess } from "@/lib/approved-access";
import { getPublicSupabaseConfig } from "@/lib/supabase/env";

const PUBLIC_PATHS = ["/login", "/auth"];

function isPublicPath(pathname: string) {
  return PUBLIC_PATHS.some(
    (path) => pathname === path || pathname.startsWith(`${path}/`),
  );
}

function isIngestPath(pathname: string) {
  return pathname.startsWith("/api/ingest");
}

function redirectToLogin(request: NextRequest, error?: string) {
  const url = request.nextUrl.clone();
  url.pathname = "/login";
  url.search = "";
  if (error) {
    url.searchParams.set("error", error);
  } else if (request.nextUrl.pathname !== "/login") {
    url.searchParams.set("next", request.nextUrl.pathname);
  }
  return NextResponse.redirect(url);
}

export async function updateSession(request: NextRequest) {
  const { pathname } = request.nextUrl;

  try {
    const config = getPublicSupabaseConfig();
    if (!config) {
      if (isPublicPath(pathname) || isIngestPath(pathname)) {
        return NextResponse.next({ request });
      }
      return redirectToLogin(request, "config");
    }

    let supabaseResponse = NextResponse.next({
      request,
    });

    const supabase = createServerClient(config.url, config.publishableKey, {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet, headers) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value),
          );
          supabaseResponse = NextResponse.next({
            request,
          });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options),
          );
          Object.entries(headers).forEach(([key, value]) =>
            supabaseResponse.headers.set(key, value),
          );
        },
      },
    });

    // Do not run code between createServerClient and supabase.auth.getClaims().
    const { data } = await supabase.auth.getClaims();
    const user = data?.claims;

    if (isIngestPath(pathname)) {
      return supabaseResponse;
    }

    if (!user && !isPublicPath(pathname)) {
      return redirectToLogin(request);
    }

    if (user) {
      const approved = await hasApprovedAccess(supabase);
      if (!approved) {
        await supabase.auth.signOut();
        const redirectResponse = redirectToLogin(request, "not_approved");
        supabaseResponse.cookies.getAll().forEach((cookie) => {
          redirectResponse.cookies.set(cookie);
        });
        return redirectResponse;
      }
    }

    if (user && pathname === "/login") {
      const url = request.nextUrl.clone();
      url.pathname = "/";
      url.search = "";
      return NextResponse.redirect(url);
    }

    return supabaseResponse;
  } catch {
    if (isPublicPath(pathname) || isIngestPath(pathname)) {
      return NextResponse.next({ request });
    }
    return redirectToLogin(request, "config");
  }
}
