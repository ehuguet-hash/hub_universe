import { redirect } from "next/navigation";
import { supabaseServer } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

type Snap = { kind: "project" | "meeting"; role: "lecteur" | "editeur"; owner: string; hub: string; self: boolean; projects: { id: string; nom: string; parentId?: string }[]; meetings: { titre?: string }[] };

// Lien de partage : « Erwan vous partage le projet X » → l'ajouter dans un de mes hubs
export default async function Partage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const supabase = await supabaseServer();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/connexion?next=" + encodeURIComponent("/partage/" + token));
  const { data } = await supabase.rpc("share_snapshot", { p_token: token });
  const s = data as Snap | null;
  if (!s) return (<main className="wrap"><div className="brand"><i />Hub Universe</div><div className="err">Ce lien de partage n&apos;est plus actif. Demandez un nouveau lien à la personne qui vous l&apos;a envoyé.</div></main>);
  const { data: hubs } = await supabase.from("memberships").select("org_id, organizations(nom)").eq("user_id", user!.id).order("created_at");
  const L = (hubs || []).map((h) => ({ id: h.org_id as string, nom: (h.organizations as unknown as { nom: string } | null)?.nom || "Hub" }));
  const top = s.projects.find((p) => !p.parentId) || s.projects[0];
  const quoi = s.kind === "project" ? `le projet « ${top?.nom || "Projet"} »` : `la réunion « ${s.meetings[0]?.titre || "Réunion"} »`;
  const sous = s.projects.length - 1, n = s.meetings.length;
  return (
    <main className="wrap" style={{ maxWidth: 520 }}>
      <div className="brand"><i />Hub Universe</div>
      <div className="card" style={{ textAlign: "center", justifyItems: "center", paddingBlock: 28, gap: 10 }}>
        <div style={{ fontSize: 40 }}>{s.kind === "project" ? "🗂️" : "🗓️"}</div>
        <h1 style={{ fontSize: 24, margin: 0 }}>{s.owner || "Un membre de Hub Universe"} vous partage {quoi}</h1>
        <p className="sub" style={{ margin: 0 }}>
          {s.kind === "project" ? `${n} réunion${n > 1 ? "s" : ""}${sous > 0 ? ` · ${sous} sous-projet${sous > 1 ? "s" : ""}` : ""} · ` : ""}
          {s.role === "editeur" ? "Éditeur : vous pouvez modifier les réunions" : "Lecteur : vous pouvez tout consulter"}
        </p>
      </div>
      {s.self ? <p className="sub">C&apos;est votre propre partage : voici le lien que vos invités reçoivent.</p> : null}
      <form method="get" action="/partage/ajouter" style={{ display: "grid", gap: 10 }}>
        <input type="hidden" name="t" value={token} />
        <div className="card" style={{ gap: 8 }}>
          <strong>Ajouter dans mon hub</strong>
          {L.length ? L.map((h, i) => (
            <label key={h.id} style={{ display: "flex", gap: 10, alignItems: "center", fontSize: 16 }}>
              <input type="radio" name="hub" value={h.id} defaultChecked={i === 0} style={{ width: 20, height: 20 }} /> {h.nom}
            </label>
          )) : <p className="sub">Créez d&apos;abord votre hub, puis rouvrez ce lien.</p>}
        </div>
        {L.length ? <button className="btn solid" type="submit">Ajouter à mon hub</button> : <a className="btn solid" href="/app">Créer mon hub</a>}
      </form>
    </main>
  );
}
