import { NextResponse } from "next/server";
import { createClient } from "../../lib/supabase/server";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const flowId = url.searchParams.get("sb_flow_id");
  const requestedNext = url.searchParams.get("next") ?? "/admin";
  const next = requestedNext === "/admin/update-password" ? requestedNext : "/admin";

  if (code) {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.exchangeCodeForSession(code, flowId ? { flowId } : undefined);
    if (!error) {
      const recovery = "redirectType" in data && data.redirectType === "recovery";
      return NextResponse.redirect(new URL(recovery ? "/admin/update-password" : next, url.origin));
    }
  }

  return NextResponse.redirect(new URL("/admin/login?error=invalid-link", url.origin));
}
