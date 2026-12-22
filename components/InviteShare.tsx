"use client";

import { useState } from "react";
import { supabaseBrowser } from "@/lib/supabase/client";

// Lien d'invitation partageable par n'importe quel canal (WhatsApp, SMS, mail, réseaux…)
export default function InviteShare({ orgId, orgNom }: { orgId: string; orgNom: string }) {
  const [url, setUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const text = `Rejoignez ${orgNom} sur App Réunion :`;

  async function create() {
    setBusy(true);
    setMsg("");
    const { data, error } = await supabaseBrowser().rpc("create_invitation", { p_org: orgId });
    setBusy(false);
    if (error || !data) return setMsg("Impossible de créer le lien pour le moment.");
    setUrl(`${location.origin}/invitation/${data}`);
  }

  async function share() {
    if (navigator.share) {
      try { await navigator.share({ title: "App Réunion", text, url }); } catch { /* partage annulé */ }
    } else copy();
  }

  async function copy() {
    try { await navigator.clipboard.writeText(url); setMsg("Lien copié."); } catch { setMsg("Copiez le lien ci-dessus."); }
  }

  if (!url)
    return (
      <div style={{ display: "grid", gap: 10 }}>
        <button className="btn solid" onClick={create} disabled={busy}>{busy ? "Création…" : "Créer un lien d'invitation"}</button>
        {msg && <div className="err">{msg}</div>}
      </div>
    );

  return (
    <div style={{ display: "grid", gap: 10 }}>
      <div className="mono">{url}</div>
      <button className="btn solid" onClick={share}>Partager le lien</button>
      <div className="share">
        <a className="btn sm" style={{ width: "100%" }} href={`https://wa.me/?text=${encodeURIComponent(text + " " + url)}`} target="_blank" rel="noreferrer">WhatsApp</a>
        <a className="btn sm" style={{ width: "100%" }} href={`sms:?&body=${encodeURIComponent(text + " " + url)}`}>SMS</a>
        <a className="btn sm" style={{ width: "100%" }} href={`mailto:?subject=${encodeURIComponent("Invitation — " + orgNom)}&body=${encodeURIComponent(text + "\n" + url)}`}>E-mail</a>
        <button className="btn sm" style={{ width: "100%" }} onClick={copy}>Copier</button>
      </div>
      {msg && <p className="sub">{msg}</p>}
      <p className="sub">Valable 14 jours, jusqu'à 50 personnes. Chacune crée son compte gratuitement en rejoignant.</p>
    </div>
  );
}
