import { NextResponse, type NextRequest } from "next/server";
import { googleConfigured, readState, readStore, writeStore, REDIRECT, SITE } from "@/lib/google";
import { memberOf } from "@/lib/googleAuth";
import { SCOPE_AGENDA } from "@/lib/google";
import { lireComptes, ecrireComptes } from "@/lib/googleAgenda";

// Retour de Google : on échange le code contre un jeton de rafraîchissement, gardé chiffré pour ce hub
export async function GET(req: NextRequest) {
  const st = readState(req.nextUrl.searchParams.get("state"));
  if (!st || !googleConfigured()) return NextResponse.redirect(`${SITE}/app`);
  const back = (q: string) => NextResponse.redirect(`${SITE}/app/hub/${st.org}?${st.quoi === "agenda" ? "gagenda" : "gmail"}=${q}`);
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
  const droit = st.quoi === "agenda" ? SCOPE_AGENDA : "https://www.googleapis.com/auth/gmail.readonly";
  if (!String(d.scope || "").split(" ").includes(droit)) return back("droits");
  let email = "";
  try { email = JSON.parse(Buffer.from(String(d.id_token).split(".")[1], "base64url").toString("utf8")).email || ""; } catch {}
  if (!email || !d.refresh_token) return back("erreur");
  if (st.quoi === "agenda") {
    // agendas : gardés avec le compte (chiffrés), donc présents sur le téléphone comme sur l'ordinateur
    const c = await lireComptes(st.org, st.uid);
    if (!c) return back("erreur");
    const avant = c.find((x) => x.email === email);
    const ok = await ecrireComptes(st.org, st.uid, [...c.filter((x) => x.email !== email), { email, rt: d.refresh_token, choix: avant?.choix || {} }].slice(-10));
    return back(ok ? "ok" : "erreur");
  }
  const store = readStore(req), k = `${st.uid}:${st.org}`;
  store[k] = [...(store[k] || []).filter((b) => b.email !== email), { email, rt: d.refresh_token }].slice(-5);
  const res = back("ok");
  writeStore(res, store);
  return res;
}
