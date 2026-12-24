import { NextResponse, type NextRequest } from "next/server";
import { googleConfigured, readState, readStore, writeStore, REDIRECT, SITE } from "@/lib/google";
import { memberOf } from "@/lib/googleAuth";

// Retour de Google : on échange le code contre un jeton de rafraîchissement, gardé chiffré pour ce hub
export async function GET(req: NextRequest) {
  const st = readState(req.nextUrl.searchParams.get("state"));
  if (!st || !googleConfigured()) return NextResponse.redirect(`${SITE}/app`);
  const back = (q: string) => NextResponse.redirect(`${SITE}/app/hub/${st.org}?gmail=${q}`);
  const me = await memberOf(st.org);
  if (!me || me.uid !== st.uid) return NextResponse.redirect(`${SITE}/app`);
  const code = req.nextUrl.searchParams.get("code");
  if (!code) return back("annule");
  const r = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ code, client_id: process.env.GOOGLE_CLIENT_ID!, client_secret: process.env.GOOGLE_CLIENT_SECRET!, redirect_uri: REDIRECT, grant_type: "authorization_code" }),
    cache: "no-store",
  });
  if (!r.ok) return back("erreur");
  const d = await r.json();
  if (!String(d.scope || "").includes("gmail.readonly")) return back("droits");
  let email = "";
  try { email = JSON.parse(Buffer.from(String(d.id_token).split(".")[1], "base64url").toString("utf8")).email || ""; } catch {}
  if (!email || !d.refresh_token) return back("erreur");
  const store = readStore(req), k = `${st.uid}:${st.org}`;
  store[k] = [...(store[k] || []).filter((b) => b.email !== email), { email, rt: d.refresh_token }].slice(-5);
  const res = back("ok");
  writeStore(res, store);
  return res;
}
