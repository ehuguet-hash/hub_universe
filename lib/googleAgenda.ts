import { seal, unseal } from "@/lib/google";
import { supabaseServer } from "@/lib/supabase/server";

// Comptes Google connectés pour les agendas, par personne et par hub.
// Le jeton est chiffré côté serveur (AES-256-GCM) et lié à la personne ; il est rangé dans ses propres réglages
// (hub_docs, protégé par les règles de la base) : la connexion suit donc d'un appareil à l'autre.
export type Compte = { email: string; rt: string; choix: Record<string, boolean> };
const DOC = "google-agenda";
type Ligne = { email: string; jeton: string; choix?: Record<string, boolean> };

const ouvrir = (data: unknown, uid: string): Compte[] =>
  (((data as { comptes?: Ligne[] } | null)?.comptes) || []).flatMap((l) => {
    const o = unseal<{ uid: string; rt: string }>(l.jeton);
    return [{ email: l.email, rt: o && o.uid === uid ? o.rt : "", choix: l.choix || {} }];
  });

export async function lireComptes(org: string, uid: string): Promise<Compte[] | null> {
  const s = await supabaseServer();
  const { data, error } = await s.from("hub_docs").select("data").eq("org_id", org).eq("user_id", uid).eq("coll", "settings").eq("doc_id", DOC).maybeSingle();
  return error ? null : ouvrir(data?.data, uid);
}

export async function ecrireComptes(org: string, uid: string, c: Compte[]): Promise<boolean> {
  const s = await supabaseServer();
  const comptes: Ligne[] = c.map((x) => ({ email: x.email, jeton: x.rt ? seal({ uid, rt: x.rt }) : "", choix: x.choix }));
  const { error } = await s.from("hub_docs").upsert({ org_id: org, user_id: uid, coll: "settings", doc_id: DOC, data: { comptes }, updated_at: new Date().toISOString() }, { onConflict: "org_id,user_id,coll,doc_id" });
  return !error;
}

// ce compte Google sert-il encore à des agendas, dans un de mes hubs ? (en cas de doute : oui)
export async function compteUtilise(uid: string, email: string): Promise<boolean> {
  const s = await supabaseServer();
  const { data, error } = await s.from("hub_docs").select("data").eq("user_id", uid).eq("coll", "settings").eq("doc_id", DOC);
  if (error) return true;
  return (data || []).some((d) => ouvrir(d.data, uid).some((c) => c.email === email));
}
