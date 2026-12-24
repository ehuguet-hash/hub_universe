import { NextResponse, type NextRequest } from "next/server";
import { supabaseServer } from "@/lib/supabase/server";
import { redirectOk } from "@/lib/mcp/config";

// La personne a cliqué « Autoriser » : on crée un code à usage unique et on revient vers l'assistant IA
export async function POST(req: NextRequest) {
  const f = await req.formData();
  const g = (k: string) => String(f.get(k) || "");
  const redirect = g("redirect_uri"), state = g("state");
  if (!redirectOk(redirect)) return new NextResponse("Assistant IA non reconnu", { status: 400 });
  const back = new URL(redirect);
  if (state) back.searchParams.set("state", state);
  if (g("decision") !== "ok") { back.searchParams.set("error", "access_denied"); return NextResponse.redirect(back, 303); }
  const supabase = await supabaseServer();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.redirect(new URL("/connexion", req.url), 303);
  const { data: code, error } = await supabase.rpc("mcp_issue_code", { p_challenge: g("code_challenge"), p_redirect: redirect, p_client: g("client_id") });
  if (error || !code) { back.searchParams.set("error", "server_error"); return NextResponse.redirect(back, 303); }
  back.searchParams.set("code", String(code));
  return NextResponse.redirect(back, 303);
}
