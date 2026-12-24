import { redirect } from "next/navigation";
import { supabaseServer } from "@/lib/supabase/server";
import { redirectOk } from "@/lib/mcp/config";

export const dynamic = "force-dynamic";
type SP = Promise<Record<string, string | undefined>>;

// Page d'accord : « Claude veut accéder à votre Hub Universe »
export default async function Authorize({ searchParams }: { searchParams: SP }) {
  const q = await searchParams;
  const redirectUri = q.redirect_uri || "";
  const bad = q.response_type !== "code" || !redirectOk(redirectUri) || !q.code_challenge || (q.code_challenge_method || "S256") !== "S256";
  if (bad) {
    return (<main className="wrap"><div className="brand"><i />Hub Universe</div><div className="err">Cette demande de connexion n'est pas valide. Recommencez depuis votre assistant IA.</div></main>);
  }
  const supabase = await supabaseServer();
  const { data: { user } } = await supabase.auth.getUser();
  const here = "/oauth/authorize?" + new URLSearchParams(q as Record<string, string>).toString();
  if (!user) redirect("/connexion?next=" + encodeURIComponent(here));
  const host = new URL(redirectUri).hostname.replace(/^www\./, "");
  const qui = /claude/.test(host) ? "Claude" : /chatgpt|openai/.test(host) ? "ChatGPT" : "Votre assistant IA";
  const { data: hubs } = await supabase.from("memberships").select("organizations(nom)").eq("user_id", user!.id);
  const noms = (hubs || []).map((h) => (h.organizations as unknown as { nom: string } | null)?.nom).filter(Boolean);
  const hidden = (k: string) => <input type="hidden" name={k} value={q[k] || ""} />;
  return (
    <main className="wrap" style={{ maxWidth: 520 }}>
      <div className="brand"><i />Hub Universe</div>
      <div className="card" style={{ textAlign: "center", justifyItems: "center", paddingBlock: 28, gap: 10 }}>
        <div style={{ fontSize: 40 }}>✨</div>
        <h1 style={{ fontSize: 26, margin: 0 }}>{qui} veut accéder à votre Hub Universe</h1>
        <p className="sub" style={{ margin: 0 }}>Connecté en tant que {user!.email}</p>
      </div>
      <div className="card" style={{ gap: 8 }}>
        <strong>{qui} pourra :</strong>
        <span>✓ lire vos réunions, synthèses et décisions</span>
        <span>✓ lire vos tâches, vos salles et projets, vos contacts</span>
        <span>✓ ajouter des tâches à vos réunions</span>
        <p className="sub" style={{ margin: "6px 0 0" }}>Hubs concernés : {noms.length ? noms.join(", ") : "aucun pour l'instant"}. Rien n'est supprimé, et vous pouvez retirer cet accès à tout moment dans Paramètres.</p>
      </div>
      <form method="post" action="/oauth/approve" style={{ display: "grid", gap: 10 }}>
        {hidden("redirect_uri")}{hidden("state")}{hidden("code_challenge")}{hidden("client_id")}
        <button className="btn solid" name="decision" value="ok" type="submit">Autoriser</button>
        <button className="btn" name="decision" value="non" type="submit">Refuser</button>
      </form>
    </main>
  );
}
