"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { supabaseBrowser } from "@/lib/supabase/client";
import InviteShare from "@/components/InviteShare";
import type { Fiche, OrgType } from "@/lib/types";

const TYPES: { v: OrgType; l: string }[] = [
  { v: "entreprise", l: "Une entreprise" },
  { v: "association", l: "Une association" },
  { v: "particulier", l: "Un particulier" },
];

export default function Bienvenue() {
  const router = useRouter();
  const supabase = supabaseBrowser();
  const [step, setStep] = useState(1);
  const [prenom, setPrenom] = useState("");
  const [nom, setNom] = useState("");
  const [type, setType] = useState<OrgType | "">("");
  const [q, setQ] = useState("");
  const [results, setResults] = useState<Fiche[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchErr, setSearchErr] = useState(false);
  const [fiche, setFiche] = useState<Fiche | null>(null);
  const [manual, setManual] = useState(false);
  const [espace, setEspace] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [org, setOrg] = useState<{ id: string; nom: string } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Prénom et nom repris d'Apple / Google quand ils sont connus
  useEffect(() => {
    (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      const { data } = await supabase.from("profiles").select("prenom, nom").eq("id", user.id).maybeSingle();
      if (data?.prenom) setPrenom(data.prenom);
      if (data?.nom) setNom(data.nom);
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Recherche dans l'annuaire public dès 3 caractères
  useEffect(() => {
    if (timer.current) clearTimeout(timer.current);
    if (q.trim().length < 3 || fiche || manual) { setResults([]); return; }
    timer.current = setTimeout(async () => {
      setSearching(true);
      setSearchErr(false);
      try {
        const r = await fetch(`/api/entreprises?type=${type}&q=${encodeURIComponent(q.trim())}`);
        const d = await r.json();
        setResults(d.results || []);
        setSearchErr(!!d.error);
      } catch {
        setSearchErr(true);
      }
      setSearching(false);
    }, 350);
  }, [q, type, fiche, manual]);

  function step1(e: React.FormEvent) {
    e.preventDefault();
    setErr("");
    if (!prenom.trim() || !type) return setErr("Indiquez votre prénom et ce que vous inscrivez.");
    if (type === "particulier") setEspace(`Espace de ${prenom.trim()}`);
    setStep(2);
  }

  async function createOrg() {
    setErr("");
    const f: Fiche | null = type === "particulier" ? { nom: espace.trim() } : manual ? { nom: q.trim() } : fiche;
    if (!f || !f.nom) return setErr(type === "particulier" ? "Donnez un nom à votre espace." : "Choisissez votre structure dans la liste, ou créez la fiche à la main.");
    setBusy(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (user) await supabase.from("profiles").update({ prenom: prenom.trim(), nom: nom.trim() || null }).eq("id", user.id);
    const { data, error } = await supabase.rpc("create_organization", {
      p_type: type,
      p_nom: f.nom,
      p_siren: f.siren ?? null,
      p_siret: f.siret ?? null,
      p_rna: f.rna ?? null,
      p_adresse: f.adresse ?? null,
      p_code_naf: f.code_naf ?? null,
      p_activite: f.activite ?? null,
    });
    setBusy(false);
    if (error || !data) return setErr("La création n'a pas abouti. Réessayez.");
    setOrg({ id: data as string, nom: f.nom });
    setStep(3);
  }

  const label = type === "association" ? "Nom ou numéro RNA de l'association" : "Nom ou numéro SIRET de l'entreprise";

  return (
    <main className="wrap">
      <div className="brand"><i />App Réunion</div>
      <div className="steps" aria-label={`Étape ${step} sur 3`}>{[1, 2, 3].map((i) => <span key={i} className={i <= step ? "on" : ""} />)}</div>
      {err && <div className="err" role="alert">{err}</div>}

      {step === 1 && (
        <form onSubmit={step1} style={{ display: "grid", gap: 16 }}>
          <h1 style={{ fontSize: 30 }}>Faisons connaissance</h1>
          <div className="row" style={{ flexWrap: "nowrap" }}>
            <label style={{ flex: 1 }}>Prénom<input value={prenom} onChange={(e) => setPrenom(e.target.value)} autoComplete="given-name" required /></label>
            <label style={{ flex: 1 }}>Nom<input value={nom} onChange={(e) => setNom(e.target.value)} autoComplete="family-name" /></label>
          </div>
          <label>
            Je m'inscris pour
            <select value={type} onChange={(e) => setType(e.target.value as OrgType)} required>
              <option value="" disabled>Choisir…</option>
              {TYPES.map((t) => <option key={t.v} value={t.v}>{t.l}</option>)}
            </select>
          </label>
          <button className="btn solid">Continuer</button>
        </form>
      )}

      {step === 2 && type !== "particulier" && (
        <div style={{ display: "grid", gap: 14 }}>
          <h1 style={{ fontSize: 30 }}>{type === "association" ? "Votre association" : "Votre entreprise"}</h1>
          <p className="lead">Tapez le nom ou le numéro : la fiche se remplit toute seule depuis l'annuaire officiel.</p>
          {!fiche && !manual && (
            <>
              <label>{label}<input value={q} onChange={(e) => setQ(e.target.value)} placeholder={type === "association" ? "Ex. Les Sables Vendée Basket" : "Ex. 123 456 789 00012"} autoFocus /></label>
              {searching && <p className="sub">Recherche…</p>}
              {searchErr && <p className="sub">L'annuaire ne répond pas pour le moment : vous pouvez créer la fiche à la main.</p>}
              {results.length > 0 && (
                <div className="sugg">
                  {results.map((r) => (
                    <button key={(r.siret || r.siren || r.rna || "") + r.nom} type="button" onClick={() => setFiche(r)}>
                      <strong>{r.nom}</strong>
                      <small>{[r.siret ? "SIRET " + r.siret : r.siren ? "SIREN " + r.siren : null, r.rna ? "RNA " + r.rna : null, r.adresse].filter(Boolean).join(" · ")}</small>
                    </button>
                  ))}
                </div>
              )}
              {q.trim().length >= 3 && !searching && (
                <button type="button" className="link" onClick={() => setManual(true)}>Je ne la trouve pas : créer la fiche avec « {q.trim()} »</button>
              )}
            </>
          )}
          {fiche && (
            <div className="card">
              <div className="fiche">
                <b>{fiche.nom}</b>
                {fiche.siret && <span>SIRET {fiche.siret}</span>}
                {fiche.rna && <span>RNA {fiche.rna}</span>}
                {fiche.adresse && <span>{fiche.adresse}</span>}
                {fiche.code_naf && <span className="sub">Code activité (NAF) {fiche.code_naf}</span>}
              </div>
              <button type="button" className="link" onClick={() => setFiche(null)}>Ce n'est pas la bonne</button>
            </div>
          )}
          {manual && (
            <div className="card">
              <label>Nom<input value={q} onChange={(e) => setQ(e.target.value)} /></label>
              <button type="button" className="link" onClick={() => setManual(false)}>Revenir à la recherche</button>
            </div>
          )}
          <button className="btn solid" onClick={createOrg} disabled={busy || (!fiche && !(manual && q.trim()))}>{busy ? "Création…" : "Créer mon espace"}</button>
          <button type="button" className="link" onClick={() => setStep(1)}>← Retour</button>
        </div>
      )}

      {step === 2 && type === "particulier" && (
        <div style={{ display: "grid", gap: 14 }}>
          <h1 style={{ fontSize: 30 }}>Votre espace</h1>
          <label>Nom de l'espace<input value={espace} onChange={(e) => setEspace(e.target.value)} /></label>
          <button className="btn solid" onClick={createOrg} disabled={busy}>{busy ? "Création…" : "Créer mon espace"}</button>
          <button type="button" className="link" onClick={() => setStep(1)}>← Retour</button>
        </div>
      )}

      {step === 3 && org && (
        <div style={{ display: "grid", gap: 14 }}>
          <div className="ok">C'est prêt : <b>{org.nom}</b> est créé, et vous en êtes l'administrateur.</div>
          <h1 style={{ fontSize: 30 }}>Invitez vos collaborateurs</h1>
          <p className="lead">Envoyez un lien par WhatsApp, SMS, mail ou réseaux sociaux. Ils rejoignent en un geste.</p>
          <InviteShare orgId={org.id} orgNom={org.nom} />
          <button className="btn" onClick={() => router.replace("/app")}>Continuer vers l'application</button>
        </div>
      )}
    </main>
  );
}
