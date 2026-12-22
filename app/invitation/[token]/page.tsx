"use client";

import { use, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabaseBrowser } from "@/lib/supabase/client";

type Preview = { org_nom: string; org_type: string; logo_url: string | null; couleur: string; valide: boolean };

export default function Invitation({ params }: { params: Promise<{ token: string }> }) {
  const { token } = use(params);
  const router = useRouter();
  const supabase = supabaseBrowser();
  const [p, setP] = useState<Preview | null | undefined>(undefined);
  const [logged, setLogged] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  useEffect(() => {
    (async () => {
      const [{ data }, { data: u }] = await Promise.all([
        supabase.rpc("get_invitation_preview", { p_token: token }),
        supabase.auth.getUser(),
      ]);
      setP(Array.isArray(data) && data.length ? (data[0] as Preview) : null);
      setLogged(!!u.user);
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  async function join() {
    setBusy(true);
    setErr("");
    const { error } = await supabase.rpc("accept_invitation", { p_token: token });
    setBusy(false);
    if (error) return setErr("Cette invitation n'est plus valable. Demandez un nouveau lien.");
    router.replace("/app");
    router.refresh();
  }

  const here = `/invitation/${token}`;

  return (
    <main className="wrap">
      <div className="brand"><i />App Réunion</div>
      {p === undefined && <p className="sub">Chargement de l'invitation…</p>}
      {p === null && <div className="err">Lien d'invitation introuvable. Vérifiez le lien reçu.</div>}
      {p && (
        <>
          <div className="card" style={{ justifyItems: "center", textAlign: "center", paddingBlock: 28 }}>
            <div style={{ width: 84, height: 84, borderRadius: "50%", background: p.couleur, display: "grid", placeItems: "center", overflow: "hidden", fontFamily: "'Space Grotesk', system-ui, sans-serif", fontWeight: 700, fontSize: 30, color: "#0b0b0b" }}>
              {p.logo_url ? <img src={p.logo_url} alt="" style={{ width: "100%", height: "100%", objectFit: "contain", background: "#fff" }} /> : p.org_nom.slice(0, 2).toUpperCase()}
            </div>
            <p className="sub">Vous êtes invité(e) à rejoindre</p>
            <h1 style={{ fontSize: 30 }}>{p.org_nom}</h1>
          </div>
          {err && <div className="err">{err}</div>}
          {!p.valide && <div className="err">Cette invitation a expiré. Demandez un nouveau lien.</div>}
          {p.valide && (logged ? (
            <button className="btn solid" onClick={join} disabled={busy}>{busy ? "Un instant…" : "Rejoindre"}</button>
          ) : (
            <>
              <a className="btn solid" href={`/connexion?next=${encodeURIComponent(here)}`}>Créer mon compte gratuit et rejoindre</a>
              <p className="sub">Apple, Google ou un code par mail : moins d'une minute.</p>
            </>
          ))}
        </>
      )}
    </main>
  );
}
