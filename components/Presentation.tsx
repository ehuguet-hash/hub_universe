"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { supabaseBrowser } from "@/lib/supabase/client";

// « Qui êtes-vous dans ce hub ? » : prénom, nom et fonction
export default function Presentation(props: { orgId: string; orgNom: string; prenom: string; nom: string; poste: string; accueil: boolean }) {
  const router = useRouter();
  const [prenom, setPrenom] = useState(props.prenom);
  const [nom, setNom] = useState(props.nom);
  const [poste, setPoste] = useState(props.poste);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setErr("");
    if (!prenom.trim()) return setErr("Indiquez votre prénom.");
    setBusy(true);
    const supabase = supabaseBrowser();
    const { data: { user } } = await supabase.auth.getUser();
    const r1 = user ? await supabase.from("profiles").update({ prenom: prenom.trim(), nom: nom.trim() || null }).eq("id", user.id) : { error: true };
    const r2 = await supabase.rpc("set_my_poste", { p_org: props.orgId, p_poste: poste });
    setBusy(false);
    if (r1.error || r2.error) return setErr("L'enregistrement n'a pas abouti. Réessayez.");
    router.replace(`/app/hub/${props.orgId}`);
    router.refresh();
  }

  return (
    <form className="card" onSubmit={save} style={{ borderColor: "var(--c2)" }}>
      {props.accueil && <div className="ok">Bienvenue dans <b>{props.orgNom}</b> !</div>}
      <h3>Qui êtes-vous dans {props.orgNom} ?</h3>
      <p className="sub">Les autres membres verront votre nom et votre fonction.</p>
      {err && <div className="err" role="alert">{err}</div>}
      <div className="row" style={{ flexWrap: "nowrap" }}>
        <label style={{ flex: 1 }}>Prénom<input value={prenom} onChange={(e) => setPrenom(e.target.value)} autoComplete="given-name" required /></label>
        <label style={{ flex: 1 }}>Nom<input value={nom} onChange={(e) => setNom(e.target.value)} autoComplete="family-name" /></label>
      </div>
      <label>Votre fonction<input value={poste} onChange={(e) => setPoste(e.target.value)} placeholder="Ex. Responsable communication" maxLength={120} /></label>
      <button className="btn solid" disabled={busy}>{busy ? "Enregistrement…" : "Enregistrer et continuer"}</button>
    </form>
  );
}
