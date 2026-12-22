"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { tokenFromLink } from "@/lib/types";

// Rejoindre un hub en collant le lien reçu
export default function Rejoindre() {
  const router = useRouter();
  const [link, setLink] = useState("");
  const [err, setErr] = useState("");

  function go(e: React.FormEvent) {
    e.preventDefault();
    const t = tokenFromLink(link);
    if (!t) return setErr("Ce lien ne ressemble pas à une invitation Hub Universe.");
    router.push(`/invitation/${t}`);
  }

  return (
    <main className="wrap">
      <div className="top">
        <div className="brand"><i />Hub Universe</div>
        <a href="/app">Mes hubs</a>
      </div>
      <h1 style={{ fontSize: 30 }}>Rejoindre un hub</h1>
      <p className="lead">Collez le lien d'invitation reçu par WhatsApp, SMS ou mail. Vous pouvez aussi simplement l'ouvrir : il vous amène directement ici.</p>
      {err && <div className="err" role="alert">{err}</div>}
      <form onSubmit={go} style={{ display: "grid", gap: 12 }}>
        <label>Lien d'invitation<input value={link} onChange={(e) => { setLink(e.target.value); setErr(""); }} placeholder="https://www.hub-universe.fr/invitation/…" autoFocus /></label>
        <button className="btn solid" disabled={!link.trim()}>Continuer</button>
      </form>
      <p className="sub">Pas de lien ? Demandez-le à l'administrateur du hub.</p>
    </main>
  );
}
