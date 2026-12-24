import { NextResponse, type NextRequest } from "next/server";
import { accessToken, boxesOf } from "@/lib/google";
import { memberOf } from "@/lib/googleAuth";

// Une pièce jointe d'un mail Gmail, affichée dans le lecteur de la page
export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams, org = q.get("org");
  const me = await memberOf(org);
  if (!me) return new NextResponse("connexion", { status: 401 });
  const b = boxesOf(req, me.uid, org!).find((x) => x.email === q.get("boite"));
  const id = q.get("id") || "", att = q.get("att") || "";
  if (!b || !/^[\w-]+$/.test(id) || !/^[\w-]+$/.test(att)) return new NextResponse("introuvable", { status: 404 });
  const at = await accessToken(b.rt);
  if (!at) return new NextResponse("reconnecter", { status: 401 });
  const r = await fetch(`https://gmail.googleapis.com/gmail/v1/users/me/messages/${id}/attachments/${att}`, { headers: { authorization: `Bearer ${at}` }, cache: "no-store" });
  if (!r.ok) return new NextResponse("introuvable", { status: 404 });
  const d = await r.json();
  const buf = Buffer.from(String(d.data || "").replace(/-/g, "+").replace(/_/g, "/"), "base64");
  const mime = q.get("mime") || "application/octet-stream";
  const safe = /^(application\/pdf|image\/(png|jpe?g|gif|webp))$/.test(mime);
  const nom = (q.get("nom") || "piece-jointe").replace(/["\r\n]/g, "");
  return new NextResponse(buf, {
    headers: {
      "content-type": safe ? mime : "application/octet-stream",
      "content-disposition": `${safe ? "inline" : "attachment"}; filename*=UTF-8''${encodeURIComponent(nom)}`,
      "cache-control": "private, max-age=3600",
      "x-content-type-options": "nosniff",
    },
  });
}
