import { supabaseServer } from "@/lib/supabase/server";

// la personne connectée, et seulement si elle est membre du hub demandé
export async function memberOf(org: string | null) {
  if (!org || !/^[\w-]{1,64}$/.test(org)) return null;
  const supabase = await supabaseServer();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const { data } = await supabase.from("memberships").select("org_id").eq("user_id", user.id).eq("org_id", org).maybeSingle();
  return data ? { uid: user.id, email: user.email || "" } : null;
}
