import { redirect } from "next/navigation";
import { supabaseServer } from "@/lib/supabase/server";
import InviteShare from "@/components/InviteShare";

// Accueil provisoire : l'application complète (salles, réunions, actions) arrive au lot suivant
export default async function AppHome() {
  const supabase = await supabaseServer();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/connexion");
  const [{ data: profile }, { data: orgs }] = await Promise.all([
    supabase.from("profiles").select("prenom, active_org_id").eq("id", user.id).maybeSingle(),
    supabase.from("memberships").select("role, organizations(id, nom, type)").eq("user_id", user.id),
  ]);
  if (!orgs || orgs.length === 0) redirect("/bienvenue");
  type Row = { role: string; organizations: { id: string; nom: string; type: string } | null };
  const rows = (orgs as unknown as Row[]).filter((r) => r.organizations);
  const active = rows.find((r) => r.organizations!.id === profile?.active_org_id) || rows[0];
  const o = active.organizations!;
  return (
    <main className="wrap">
      <div className="brand"><i />{o.nom}</div>
      <h1 style={{ fontSize: 32 }}>Bonjour{profile?.prenom ? " " + profile.prenom : ""}</h1>
      <p className="lead">Votre compte est prêt. Les salles de réunion et l'enregistrement arrivent dans la prochaine version.</p>
      <div className="card">
        <h3>Mes organisations</h3>
        {rows.map((r) => (
          <div key={r.organizations!.id} className="row" style={{ justifyContent: "space-between" }}>
            <span>{r.organizations!.nom}</span>
            <span className="sub">{r.role === "admin" ? "Administrateur" : r.role === "invite" ? "Invité" : "Membre"}</span>
          </div>
        ))}
        <a className="btn sm" href="/bienvenue">+ Créer une autre organisation</a>
      </div>
      {active.role === "admin" && (
        <div className="card">
          <h3>Inviter dans {o.nom}</h3>
          <InviteShare orgId={o.id} orgNom={o.nom} />
        </div>
      )}
    </main>
  );
}
