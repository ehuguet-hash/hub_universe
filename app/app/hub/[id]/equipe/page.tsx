import { notFound, redirect } from "next/navigation";
import { supabaseServer } from "@/lib/supabase/server";
import InviteShare from "@/components/InviteShare";
import Presentation from "@/components/Presentation";
import RenameHub from "@/components/RenameHub";
import MemberRang from "@/components/MemberRang";
import { ROLE_LABEL, TYPE_LABEL, initials } from "@/lib/types";

// Intérieur d'un hub : qui je suis ici, les membres, les invitations, puis (bientôt) les salles
export default async function Hub({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ bienvenue?: string }> }) {
  const { id } = await params;
  const { bienvenue } = await searchParams;
  const supabase = await supabaseServer();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/connexion?next=" + encodeURIComponent(`/app/hub/${id}`));

  const [{ data: hub }, { data: members }, { data: me }] = await Promise.all([
    supabase.from("organizations").select("id, nom, type, couleur, adresse, siret, rna, rangs").eq("id", id).maybeSingle(),
    supabase.from("memberships").select("user_id, role, rang, poste, created_at").eq("org_id", id).order("created_at"),
    supabase.from("profiles").select("prenom, nom").eq("id", user.id).maybeSingle(),
  ]);
  if (!hub) notFound();
  await supabase.from("profiles").update({ active_org_id: id }).eq("id", user.id);

  const ids = (members || []).map((m) => m.user_id);
  const { data: people } = ids.length ? await supabase.from("profiles").select("id, prenom, nom").in("id", ids) : { data: [] };
  const who = new Map((people || []).map((p) => [p.id, p]));
  const mine = (members || []).find((m) => m.user_id === user.id);
  const isAdmin = mine?.role === "admin";
  const needIntro = !!bienvenue || !mine?.poste || !me?.prenom;

  return (
    <main className="wrap">
      <div className="top">
        <a href="/app">‹ Mes hubs</a>
        <a href={`/app/hub/${hub.id}`}>Réunions ›</a>
      </div>

      <div className="hub" style={{ boxShadow: "none" }}>
        <span className="av" style={{ background: hub.couleur, width: 56, height: 56, fontSize: 19 }}>{initials(hub.nom)}</span>
        <span className="t">
          <b style={{ fontSize: 22, fontFamily: "'Space Grotesk', sans-serif" }}>{hub.nom}</b>
          <small>{[TYPE_LABEL[hub.type], hub.siret ? "SIRET " + hub.siret : hub.rna ? "RNA " + hub.rna : null].filter(Boolean).join(" · ")}</small>
        </span>
      </div>

      {needIntro && (
        <Presentation
          orgId={hub.id}
          orgNom={hub.nom}
          prenom={me?.prenom || ""}
          nom={me?.nom || ""}
          poste={mine?.poste || ""}
          accueil={!!bienvenue}
        />
      )}

      {!needIntro && <a className="btn solid" href={`/app/hub/${hub.id}`}>Ouvrir les réunions de {hub.nom}</a>}

      <div className="card">
        <h3>Membres · {members?.length || 0}</h3>
        {isAdmin && <p className="sub">Choisissez le rang de chacun : Dirigeant et Administrateur peuvent inviter et gérer le hub. « + Ajouter un rang » crée un rang à vous (il sert aussi d'étiquette de recherche).</p>}
        {(members || []).map((m) => {
          const p = who.get(m.user_id);
          const name = [p?.prenom, p?.nom].filter(Boolean).join(" ") || "Nouveau membre";
          return (
            <div key={m.user_id} className="member">
              <span className="av sm">{initials(name)}</span>
              <span className="t">
                <span>{name}{m.user_id === user.id ? " (vous)" : ""}</span>
                {m.poste && <small>{m.poste}</small>}
              </span>
              {isAdmin ? <MemberRang orgId={hub.id} userId={m.user_id} rang={m.rang || ROLE_LABEL[m.role]} rangs={hub.rangs || []} /> : <span className="badge">{m.rang || ROLE_LABEL[m.role]}</span>}
            </div>
          );
        })}
      </div>

      {isAdmin && <RenameHub orgId={hub.id} nom={hub.nom} />}

      {isAdmin && (
        <div className="card">
          <h3>Inviter dans {hub.nom}</h3>
          <p className="sub">Envoyez le lien par WhatsApp, SMS ou mail : la personne crée son compte et entre directement dans ce hub.</p>
          <InviteShare orgId={hub.id} orgNom={hub.nom} />
        </div>
      )}
      <a className="btn" href="/deconnexion">Se déconnecter</a>
    </main>
  );
}
