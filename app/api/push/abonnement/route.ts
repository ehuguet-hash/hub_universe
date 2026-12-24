import { NextResponse, type NextRequest } from "next/server";
import { supabaseServer } from "@/lib/supabase/server";

// La clé publique (GET), activer (POST) ou couper (DELETE) les notifications de cet appareil
export async function GET() {
  return NextResponse.json({ cle: process.env.NEXT_PUBLIC_VAPID_KEY || null });
}
async function agir(req: NextRequest, couper: boolean) {
  const supabase = await supabaseServer();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "connexion" }, { status: 401 });
  const b = (await req.json().catch(() => ({}))) as { endpoint?: string; keys?: { p256dh?: string; auth?: string } };
  const { error } = couper
    ? await supabase.rpc("hub_push_couper", { p_endpoint: String(b.endpoint || "") })
    : await supabase.rpc("hub_push_activer", { p_endpoint: String(b.endpoint || ""), p_p256dh: String(b.keys?.p256dh || ""), p_auth: String(b.keys?.auth || "") });
  return error ? NextResponse.json({ error: "refusé" }, { status: 400 }) : new NextResponse(null, { status: 204 });
}
export const POST = (req: NextRequest) => agir(req, false);
export const DELETE = (req: NextRequest) => agir(req, true);
