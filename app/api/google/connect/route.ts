import { NextResponse, type NextRequest } from "next/server";
import { googleConfigured, signState, REDIRECT, SCOPES, SCOPES_AGENDA, SITE } from "@/lib/google";
import { memberOf } from "@/lib/googleAuth";

// Ouvre la page Google (connexion + autorisation de lecture) pour un hub : les mails, ou les agendas avec ?quoi=agenda
export async function GET(req: NextRequest) {
  const org = req.nextUrl.searchParams.get("org");
  const me = await memberOf(org);
  if (!me) return NextResponse.redirect(`${SITE}/app`);
  const quoi = req.nextUrl.searchParams.get("quoi") === "agenda" ? "agenda" : "mail";
  if (!googleConfigured()) return NextResponse.redirect(`${SITE}/app/hub/${org}?${quoi === "agenda" ? "gagenda" : "gmail"}=config`);
  const u = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  u.search = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID!,
    redirect_uri: REDIRECT,
    response_type: "code",
    scope: (quoi === "agenda" ? SCOPES_AGENDA : SCOPES).join(" "),
    access_type: "offline",
    prompt: "consent select_account",
    include_granted_scopes: "true",
    state: signState({ uid: me.uid, org: org!, quoi }),
    ...(req.nextUrl.searchParams.get("hint") ? { login_hint: req.nextUrl.searchParams.get("hint")! } : {}),
  }).toString();
  return NextResponse.redirect(u.toString());
}
