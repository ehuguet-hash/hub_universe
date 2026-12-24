import { NextResponse, type NextRequest } from "next/server";
import { timingSafeEqual } from "crypto";
import * as webpush from "web-push";

export const runtime = "nodejs";
export const maxDuration = 30;
const HOTES = /^https:\/\/([a-z0-9-]+\.)*(googleapis\.com|push\.apple\.com|push\.services\.mozilla\.com|notify\.windows\.com)\//;
type Abo = { endpoint: string; keys: { p256dh: string; auth: string } };

// Appelée uniquement par la base (code secret) : envoie la notification aux appareils d'une personne
export async function POST(req: NextRequest) {
  const code = process.env.PUSH_SECRET || "", recu = req.headers.get("x-hub-secret") || "";
  const a = Buffer.from(code), b = Buffer.from(recu);
  if (!code || a.length !== b.length || !timingSafeEqual(a, b)) return NextResponse.json({ error: "refusé" }, { status: 401 });
  const pub = process.env.NEXT_PUBLIC_VAPID_KEY, priv = process.env.VAPID_PRIVATE_KEY;
  if (!pub || !priv) return NextResponse.json({ error: "clés absentes" }, { status: 503 });
  const d = (await req.json().catch(() => null)) as { abonnements?: Abo[]; titre?: string; texte?: string; org?: string; id?: number; important?: boolean } | null;
  if (!d || !Array.isArray(d.abonnements)) return NextResponse.json({ error: "demande" }, { status: 400 });
  webpush.setVapidDetails("mailto:contact@hub-universe.fr", pub, priv);
  const corps = JSON.stringify({ titre: String(d.titre || "Hub Universe").slice(0, 120), texte: String(d.texte || "").slice(0, 300), url: `/app/hub/${encodeURIComponent(String(d.org || ""))}?notif=${Number(d.id) || ""}`, id: d.id, important: !!d.important });
  const r = await Promise.allSettled(d.abonnements.slice(0, 10).filter((x) => HOTES.test(x?.endpoint || "")).map((x) => webpush.sendNotification(x, corps, { TTL: 86400, urgency: d.important ? "high" : "normal" })));
  return NextResponse.json({ envoyes: r.filter((x) => x.status === "fulfilled").length });
}
