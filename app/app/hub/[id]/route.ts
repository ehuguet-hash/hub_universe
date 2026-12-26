import { NextResponse, type NextRequest } from "next/server";
import { supabaseServer } from "@/lib/supabase/server";
import template from "@/lib/reunionTemplate";

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

// Entrer dans un hub = ouvrir l'application de réunion de ce hub
export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await supabaseServer();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.redirect(new URL("/connexion?next=" + encodeURIComponent(`/app/hub/${id}`), req.url));

  const [{ data: hub }, { data: members }, { data: me }, { data: myHubs }, { data: otherDocs }] = await Promise.all([
    supabase.from("organizations").select("id, nom, rangs").eq("id", id).maybeSingle(),
    supabase.from("memberships").select("user_id, poste, rang, role").eq("org_id", id),
    supabase.from("profiles").select("prenom, nom, email_contact, telephone, linkedin").eq("id", user.id).maybeSingle(),
    supabase.from("memberships").select("organizations(id, nom, couleur)").eq("user_id", user.id).order("created_at"),
    // Univers : les salles et projets de mes autres hubs (constellations et liens), chargés en même temps
    supabase.from("hub_docs").select("org_id, data").eq("coll", "projects").eq("user_id", user.id).neq("org_id", id),
  ]);
  const projetsDe = (org: string) => {
    const ps = (otherDocs || []).filter((d) => d.org_id === org).map((d) => d.data as { id: string; nom: string; parentId?: string | null });
    const nm = new Map(ps.map((x) => [x.id, x.nom]));
    return ps.map((x) => ({ nom: x.nom, parent: x.parentId ? nm.get(x.parentId) || null : null }));
  };
  if (!hub) return NextResponse.redirect(new URL("/app", req.url));
  const mine = (members || []).find((m) => m.user_id === user.id);
  // Première visite : se présenter (nom, fonction) avant d'entrer
  if (!mine?.poste && !me?.prenom) return NextResponse.redirect(new URL(`/app/hub/${id}/equipe?bienvenue=1`, req.url));
  // mémoriser le hub actif sans faire attendre l'affichage
  const remember = supabase.from("profiles").update({ active_org_id: id }).eq("id", user.id);

  const others = (members || []).filter((m) => m.user_id !== user.id);
  const [{ data: people }, , { data: aiSt }] = await Promise.all([others.length ? supabase.from("profiles").select("id, prenom, nom, email_contact, telephone, linkedin").in("id", others.map((m) => m.user_id)) : Promise.resolve({ data: [] as { id: string; prenom: string | null; nom: string | null; email_contact: string | null; telephone: string | null; linkedin: string | null }[] }), remember, supabase.rpc("mcp_status", { p_org: id })]);
  const team = others.map((m) => {
    const p = (people || []).find((x) => x.id === m.user_id);
    return { id: m.user_id, hub: true, prenom: p?.prenom || "", nom: p?.nom || "", poste: m.poste || "", rang: m.rang || "", entreprise: hub.nom, email: p?.email_contact || "", tel: p?.telephone || "", linkedin: p?.linkedin || "" };
  }).filter((t) => t.prenom || t.nom);

  // Accès complet (bêta-testeurs) : adresses listées dans la variable Vercel BETA_EMAILS, séparées par des virgules
  const beta = (process.env.BETA_EMAILS || "").toLowerCase().split(/[\s,;]+/).filter(Boolean);
  const plan = beta.includes((user.email || "").toLowerCase()) ? "beta" : "gratuit";
  const limites = process.env.LIMITES_ACTIVES === "1";
  const ctx = { plan, limites, org: hub.id, hub: hub.nom, uid: user.id, prenom: me?.prenom || "", nom: me?.nom || "", poste: mine?.poste || "", rang: mine?.rang || "", admin: mine?.role === "admin", rangs: hub.rangs || [], hubs: ((myHubs || []) as unknown as { organizations: { id: string; nom: string; couleur: string } | null }[]).map((r) => r.organizations).filter(Boolean).map((o) => ({ id: o!.id, nom: o!.nom, couleur: o!.couleur || "#b8f5d0", href: `/app/hub/${o!.id}`, projets: o!.id === id ? [] : projetsDe(o!.id) })), email: me?.email_contact || user.email || "", tel: me?.telephone || "", linkedin: me?.linkedin || "", team, ai: Array.isArray(aiSt) ? (aiSt as string[]).filter((x) => x && !x.startsWith("hu_")).concat((aiSt as string[]).some((x) => x && x.startsWith("hu_")) ? ["Claude"] : []).filter((x, i, a) => a.indexOf(x) === i) : [] };
  const boot = `<script>window.HUB=${JSON.stringify(ctx).replace(/</g, "\\u003c")};</script><script src="/hub-shim.js"></script>`;
  const nav = `<nav class="hubnav"><a href="/app">Mes hubs</a><a href="/app/hub/${esc(hub.id)}/equipe">Équipe</a></nav>`;
  const html = template.replace("<!--HUB_BOOT-->", boot).replace("<!--HUB_NAV-->", nav);
  return new NextResponse(html, { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "private, no-store" } });
}
