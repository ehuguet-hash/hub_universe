import { NextResponse, type NextRequest } from "next/server";
import { readStore, writeStore } from "@/lib/google";
import { memberOf } from "@/lib/googleAuth";

// Déconnecter une boîte Gmail d'un hub (le droit d'accès est aussi retiré chez Google)
export async function POST(req: NextRequest) {
  const b = await req.json().catch(() => ({}));
  const me = await memberOf(b.org || null);
  if (!me) return NextResponse.json({ error: "connexion" }, { status: 401 });
  const store = readStore(req), k = `${me.uid}:${b.org}`;
  const box = (store[k] || []).find((x) => x.email === b.email);
  if (box) await fetch("https://oauth2.googleapis.com/revoke?token=" + encodeURIComponent(box.rt), { method: "POST" }).catch(() => {});
  store[k] = (store[k] || []).filter((x) => x.email !== b.email);
  const res = NextResponse.json({ ok: true });
  writeStore(res, store);
  return res;
}
