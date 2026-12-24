import crypto from "node:crypto";
import type { NextRequest, NextResponse } from "next/server";

// Connexion Google (Gmail en lecture seule) pour un hub.
// Les jetons de rafraîchissement sont gardés chiffrés (AES-256-GCM) dans un cookie httpOnly,
// rangés par personne et par hub : rien n'est écrit dans la base.
// Variables Vercel nécessaires : GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET.

export const SITE = process.env.NEXT_PUBLIC_SITE_URL || "https://www.hub-universe.fr";
export const REDIRECT = `${SITE}/api/google/callback`;
export const SCOPES = ["openid", "email", "https://www.googleapis.com/auth/gmail.readonly"];
// Agendas : lecture seule de la liste des agendas et des rendez-vous
export const SCOPE_AGENDA = "https://www.googleapis.com/auth/calendar.readonly";
export const SCOPES_AGENDA = ["openid", "email", SCOPE_AGENDA];
const COOKIE = "hu_gml";

export const googleConfigured = () => !!(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);

const key = () => crypto.createHash("sha256").update("hub-universe:" + (process.env.GOOGLE_CLIENT_SECRET || "")).digest();

export function seal(obj: unknown): string {
  const iv = crypto.randomBytes(12);
  const c = crypto.createCipheriv("aes-256-gcm", key(), iv);
  const enc = Buffer.concat([c.update(JSON.stringify(obj), "utf8"), c.final()]);
  return Buffer.concat([iv, c.getAuthTag(), enc]).toString("base64url");
}
export function unseal<T>(s: string | undefined): T | null {
  if (!s) return null;
  try {
    const b = Buffer.from(s, "base64url");
    const d = crypto.createDecipheriv("aes-256-gcm", key(), b.subarray(0, 12));
    d.setAuthTag(b.subarray(12, 28));
    return JSON.parse(Buffer.concat([d.update(b.subarray(28)), d.final()]).toString("utf8")) as T;
  } catch {
    return null;
  }
}

export type Box = { email: string; rt: string };
type Store = Record<string, Box[]>; // clé : "<uid>:<hub>"

export const readStore = (req: NextRequest): Store => unseal<Store>(req.cookies.get(COOKIE)?.value) || {};
export function writeStore(res: NextResponse, s: Store) {
  for (const k of Object.keys(s)) if (!s[k].length) delete s[k];
  res.cookies.set(COOKIE, seal(s), { httpOnly: true, secure: true, sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 365 });
}
export const boxesOf = (req: NextRequest, uid: string, org: string) => readStore(req)[`${uid}:${org}`] || [];

// état signé pour le retour de Google
export type Quoi = "mail" | "agenda";
export function signState(o: { uid: string; org: string; quoi?: Quoi }) {
  const body = Buffer.from(JSON.stringify({ ...o, t: Date.now() })).toString("base64url");
  const sig = crypto.createHmac("sha256", key()).update(body).digest("base64url");
  return body + "." + sig;
}
export function readState(s: string | null): { uid: string; org: string; quoi: Quoi } | null {
  if (!s) return null;
  const [body, sig] = s.split(".");
  if (!body || !sig) return null;
  const ok = crypto.createHmac("sha256", key()).update(body).digest("base64url");
  if (ok.length !== sig.length || !crypto.timingSafeEqual(Buffer.from(ok), Buffer.from(sig))) return null;
  try {
    const o = JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
    if (Date.now() - o.t > 15 * 60 * 1000) return null;
    return { uid: String(o.uid), org: String(o.org), quoi: o.quoi === "agenda" ? "agenda" : "mail" };
  } catch {
    return null;
  }
}

export async function accessToken(rt: string): Promise<string | null> {
  const r = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ client_id: process.env.GOOGLE_CLIENT_ID!, client_secret: process.env.GOOGLE_CLIENT_SECRET!, refresh_token: rt, grant_type: "refresh_token" }),
    cache: "no-store",
  });
  if (!r.ok) return null;
  const d = await r.json();
  return d.access_token || null;
}

// ---- lecture d'un mail Gmail ----
type Part = { mimeType?: string; filename?: string; body?: { data?: string; size?: number; attachmentId?: string }; parts?: Part[]; headers?: { name: string; value: string }[] };
const b64 = (s?: string) => (s ? Buffer.from(s.replace(/-/g, "+").replace(/_/g, "/"), "base64").toString("utf8") : "");
const stripHtml = (s: string) =>
  s.replace(/<style[\s\S]*?<\/style>|<script[\s\S]*?<\/script>/gi, " ").replace(/<br\s*\/?>|<\/p>|<\/div>|<\/li>/gi, "\n").replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;|&rsquo;/g, "'").replace(/&eacute;/g, "é").replace(/&egrave;/g, "è").replace(/&agrave;/g, "à")
    .replace(/[ \t]+/g, " ").replace(/\n\s*\n\s*/g, "\n\n").trim();

export function parseMessage(m: { id: string; threadId?: string; labelIds?: string[]; snippet?: string; internalDate?: string; payload?: Part }) {
  const hd = (n: string) => (m.payload?.headers || []).find((x) => x.name.toLowerCase() === n)?.value || "";
  let plain = "", html = "";
  const pj: { nom: string; mime: string; taille: number; att: string }[] = [];
  const walk = (p?: Part) => {
    if (!p) return;
    if (p.filename && p.body?.attachmentId) pj.push({ nom: p.filename, mime: p.mimeType || "", taille: p.body.size || 0, att: p.body.attachmentId });
    else if (p.mimeType === "text/plain" && p.body?.data && !plain) plain = b64(p.body.data);
    else if (p.mimeType === "text/html" && p.body?.data && !html) html = b64(p.body.data);
    (p.parts || []).forEach(walk);
  };
  walk(m.payload);
  const from = hd("from");
  const mm = from.match(/^\s*"?([^"<]*?)"?\s*<([^>]+)>/);
  const texte = (plain || stripHtml(html)).replace(/\r/g, "");
  // on coupe l'historique cité (« Le … a écrit : », « De : … »)
  const cut = texte.search(/\n(Le .{5,120} a écrit ?:|On .{5,120} wrote:|-{2,} ?Message d'origine|De ?: .+\nEnvoyé ?:|From: .+\nSent: )/);
  return {
    id: m.id,
    fil: m.threadId || "",
    de: (mm ? mm[1] : from).trim() || (mm ? mm[2] : from),
    mail: (mm ? mm[2] : from).trim(),
    a: hd("to"),
    sujet: hd("subject") || "(sans objet)",
    date: new Date(Number(m.internalDate || Date.now())).toISOString(),
    nonLu: (m.labelIds || []).includes("UNREAD"),
    extrait: stripHtml(m.snippet || "").replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n))),
    texte: (cut > 80 ? texte.slice(0, cut) : texte).slice(0, 8000),
    pj,
  };
}
