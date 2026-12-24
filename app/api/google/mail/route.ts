import { NextResponse, type NextRequest } from "next/server";
import { accessToken, boxesOf, googleConfigured, parseMessage } from "@/lib/google";
import { memberOf } from "@/lib/googleAuth";

// Derniers mails reçus des boîtes Gmail connectées à ce hub (lecture seule)
export const maxDuration = 30;
const G = "https://gmail.googleapis.com/gmail/v1/users/me";

export async function GET(req: NextRequest) {
  const org = req.nextUrl.searchParams.get("org");
  const me = await memberOf(org);
  if (!me) return NextResponse.json({ error: "connexion" }, { status: 401 });
  if (!googleConfigured()) return NextResponse.json({ configured: false, boxes: [], mails: [] });
  const boxes = boxesOf(req, me.uid, org!);
  const n = Math.min(Number(req.nextUrl.searchParams.get("n")) || 25, 40);
  const out = await Promise.all(boxes.map(async (b) => {
    const at = await accessToken(b.rt);
    if (!at) return { email: b.email, ok: false, mails: [] };
    const H = { authorization: `Bearer ${at}` };
    const l = await fetch(`${G}/messages?maxResults=${n}&q=${encodeURIComponent("in:inbox -category:promotions -category:social newer_than:30d")}`, { headers: H, cache: "no-store" });
    if (!l.ok) return { email: b.email, ok: false, mails: [] };
    const ids: { id: string }[] = (await l.json()).messages || [];
    const ms = await Promise.all(ids.map(async ({ id }) => {
      const r = await fetch(`${G}/messages/${id}?format=full`, { headers: H, cache: "no-store" });
      return r.ok ? parseMessage(await r.json()) : null;
    }));
    return { email: b.email, ok: true, mails: ms.filter(Boolean) };
  }));
  return NextResponse.json(
    { configured: true, boxes: out.map((o) => ({ email: o.email, ok: o.ok })), mails: out.flatMap((o, i) => o.mails.map((m) => ({ ...m!, box: i, boite: o.email }))) },
    { headers: { "cache-control": "private, no-store" } }
  );
}
