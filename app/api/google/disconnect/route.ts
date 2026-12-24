import { NextResponse, type NextRequest } from "next/server";
import { readStore, writeStore } from "@/lib/google";
import { memberOf } from "@/lib/googleAuth";
import { compteUtilise } from "@/lib/googleAgenda";

// Déconnecter une boîte Gmail d'un hub (le droit d'accès est aussi retiré chez Google)
export async function POST(req: NextRequest) {
  const b = await req.json().catch(() => ({}));
  const me = await memberOf(b.org || null);
  if (!me) return NextResponse.json({ error: "connexion" }, { status: 401 });
  const store = readStore(req), k = `${me.uid}:${b.org}`;
  const box = (store[k] || []).find((x) => x.email === b.email);
  // Google retire tous les droits d'un compte d'un coup : on ne le fait que si ses agendas ne sont plus utilisés
  if (box && !(await compteUtilise(me.uid, box.email))) await fetch("https://oauth2.googleapis.com/revoke?token=" + encodeURIComponent(box.rt), { method: "POST" }).catch(() => {});
  store[k] = (store[k] || []).filter((x) => x.email !== b.email);
  const res = NextResponse.json({ ok: true });
  writeStore(res, store);
  return res;
}
