"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { supabaseBrowser } from "@/lib/supabase/client";

// Rang d'un membre, modifiable par les administrateurs ; « + Ajouter un rang » crée un rang personnalisé
export default function MemberRang({ orgId, userId, rang, rangs }: { orgId: string; userId: string; rang: string; rangs: string[] }) {
  const router = useRouter();
  const [v, setV] = useState(rang);
  const [adding, setAdding] = useState(false);
  const [nv, setNv] = useState("");
  const [err, setErr] = useState("");

  async function apply(next: string) {
    setErr("");
    const { error } = await supabaseBrowser().rpc("set_member_rang", { p_org: orgId, p_user: userId, p_rang: next });
    if (error) {
      setErr(error.message.includes("au moins un administrateur") ? "Il faut garder au moins un administrateur." : "Rang non modifié.");
      setV(rang);
      return;
    }
    setV(next);
    router.refresh();
  }

  if (adding)
    return (
      <span className="row" style={{ flexWrap: "nowrap", gap: 6 }}>
        <input value={nv} onChange={(e) => setNv(e.target.value)} placeholder="Nouveau rang" maxLength={60} autoFocus style={{ minHeight: 38, padding: "6px 10px", width: 130 }} />
        <button type="button" className="btn sm solid" disabled={!nv.trim()} onClick={() => { setAdding(false); apply(nv.trim()); setNv(""); }}>OK</button>
        <button type="button" className="btn sm" onClick={() => setAdding(false)} aria-label="Annuler">×</button>
      </span>
    );

  return (
    <span style={{ display: "grid", gap: 2, justifyItems: "end" }}>
      <select
        aria-label="Rang"
        value={v}
        onChange={(e) => (e.target.value === "__add" ? setAdding(true) : apply(e.target.value))}
        style={{ minHeight: 38, padding: "6px 10px", width: "auto", fontSize: 14, fontWeight: 600 }}
      >
        {[...new Set([...rangs, v].filter(Boolean))].map((r) => <option key={r} value={r}>{r}</option>)}
        <option value="__add">+ Ajouter un rang…</option>
      </select>
      {err && <small style={{ color: "#b3261e", fontSize: 12 }}>{err}</small>}
    </span>
  );
}
