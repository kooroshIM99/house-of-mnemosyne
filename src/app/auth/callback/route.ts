import { NextResponse } from "next/server";

import { getPublicSiteUrl, hasSupabaseConfig } from "@/lib/env";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  if (!hasSupabaseConfig()) {
    return NextResponse.redirect(new URL("/", getPublicSiteUrl()));
  }

  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const next = url.searchParams.get("next") || "/dashboard";
  const supabase = await createServerSupabaseClient();

  if (!supabase || !code) {
    return NextResponse.redirect(new URL("/", getPublicSiteUrl()));
  }

  await supabase.auth.exchangeCodeForSession(code);
  return NextResponse.redirect(new URL(next, getPublicSiteUrl()));
}
