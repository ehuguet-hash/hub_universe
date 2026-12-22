"use client";

import { use, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabaseBrowser } from "@/lib/supabase/client";
import { initials, TYPE_LABEL } from "@/lib/types";

type Preview = { org_nom: string; org_type: string; logo_url: string | null; couleur: string; valide: boolean; deja_membre: boolean; org_id: string | null };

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
      const { data: u } = await supabase.auth.getUser();
      const { data } = await supabase.rpc("get_invitation_preview", { p_token: token });
      setP(Array.isArray(data) && data.length ? (data[0] as Preview) : null);
      setLogged(!!u.user);
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  async function join() {
    setBusy(true);
    setErr("");
    const { data, error } = await supabase.rpc("accept_invitation", { p_token: token });
    if (error || !data) {
      setBusy(false);
      return setErr("Cette invitation n'est plus valable. Demandez un nouveau lien.");
    }
    router.replace(`/app/hub/${data}/equipe?bienvenue=1`);
  }

  const here = `/invitation/${token}`;

  return (
    <main className="wrap">
      <div className="brand"><i />Hub Universe</div>
      {p === undefined && <p className="sub">Chargement de l'invitation…</p>}
      {p === null && <div className="err">Lien d'invitation introuvable. Vérifiez le lien reçu.</div>}
      {p && (
        <>
          <div className="card" style={{ justifyItems: "center", textAlign: "center", paddingBlock: 28 }}>
            <div className="av" style={{ width: 84, height: 84, fontSize: 30, background: p.couleur, overflow: "hidden" }}>
              {p.logo_url ? <img src={p.logo_url} alt="" style={{ width: "100%", height: "100%", objectFit: "contain", background: "#fff" }} /> : initials(p.org_nom)}
            </div>
            <p className="sub">{p.deja_membre ? "Vous faites déjà partie du hub" : "Vous êtes invité(e) à rejoindre le hub"}</p>
            <h1 style={{ fontSize: 30 }}>{p.org_nom}</h1>
            <p className="sub">{TYPE_LABEL[p.org_type]}</p>
          </div>
          {err && <div className="err">{err}</div>}

          {p.deja_membre && p.org_id ? (
            <a className="btn solid" href={`/app/hub/${p.org_id}`}>Entrer dans le hub</a>
          ) : !p.valide ? (
            <div className="err">Cette invitation a expiré. Demandez un nouveau lien à l'administrateur du hub.</div>
          ) : logged ? (
            <>
              <button className="btn solid" onClick={join} disabled={busy}>{busy ? "Un instant…" : "Rejoindre le hub"}</button>
              <p className="sub">Juste après, vous indiquerez qui vous êtes dans {p.org_nom}.</p>
            </>
          ) : (
            <>
              <a className="btn solid" href={`/connexion?next=${encodeURIComponent(here)}`}>Créer mon compte et rejoindre</a>
              <p className="sub">Google ou un code par mail : moins d'une minute, gratuit.</p>
            </>
          )}
        </>
      )}
    </main>
  );
}
