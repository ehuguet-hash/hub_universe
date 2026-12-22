"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { supabaseBrowser } from "@/lib/supabase/client";

// Renommer le hub (administrateurs)
export default function RenameHub({ orgId, nom }: { orgId: string; nom: string }) {
  const router = useRouter();
  const [v, setV] = useState(nom);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!v.trim() || v.trim() === nom) return;
    setBusy(true);
    const { error } = await supabaseBrowser().from("organizations").update({ nom: v.trim() }).eq("id", orgId);
    setBusy(false);
    setMsg(error ? "Le nom n'a pas pu être changé." : "Nom enregistré.");
    if (!error) router.refresh();
  }

  return (
    <form className="card" onSubmit={save}>
      <h3>Nom du hub</h3>
      <div className="row" style={{ flexWrap: "nowrap" }}>
        <input value={v} onChange={(e) => { setV(e.target.value); setMsg(""); }} maxLength={200} aria-label="Nom du hub" />
        <button className="btn sm solid" disabled={busy || !v.trim() || v.trim() === nom}>Enregistrer</button>
      </div>
      {msg && <p className="sub">{msg}</p>}
    </form>
  );
}
