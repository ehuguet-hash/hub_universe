"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { supabaseBrowser } from "@/lib/supabase/client";
import InviteShare from "@/components/InviteShare";
import type { Fiche, OrgType } from "@/lib/types";

const TYPES: { v: OrgType; l: string; d: string }[] = [
  { v: "entreprise", l: "Une entreprise", d: "Recherche par nom ou SIRET dans l'annuaire officiel." },
  { v: "association", l: "Une association", d: "Recherche par nom ou numéro RNA." },
  { v: "particulier", l: "Moi-même", d: "Un espace personnel, sans structure." },
];

function Bienvenue() {
  const router = useRouter();
  const creer = useSearchParams().get("creer") === "1";
  const supabase = supabaseBrowser();
  const [step, setStep] = useState(creer ? 2 : 1);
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
  const [hubNom, setHubNom] = useState("");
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

  async function saveName() {
    const { data: { user } } = await supabase.auth.getUser();
    if (user) await supabase.from("profiles").update({ prenom: prenom.trim(), nom: nom.trim() || null }).eq("id", user.id);
  }

  async function choose(next: "creer" | "rejoindre") {
    setErr("");
    if (!prenom.trim()) return setErr("Indiquez votre prénom.");
    setBusy(true);
    await saveName();
    setBusy(false);
    if (next === "rejoindre") return router.push("/rejoindre");
    setStep(2);
  }

  function pickType(t: OrgType) {
    setType(t);
    setFiche(null);
    setManual(false);
    setQ("");
    if (t === "particulier") setEspace(prenom.trim() ? `Espace de ${prenom.trim()}` : "Mon espace");
  }

  async function createOrg() {
    setErr("");
    const f: Fiche | null = type === "particulier" ? { nom: espace.trim() } : manual ? { nom: q.trim() } : fiche ? { ...fiche, nom: hubNom.trim() || fiche.nom } : null;
    if (!f || !f.nom) return setErr(type === "particulier" ? "Donnez un nom à votre espace." : "Choisissez votre structure dans la liste, ou créez la fiche à la main.");
    setBusy(true);
    if (!creer) await saveName();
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
      <div className="top">
        <div className="brand"><i />Hub Universe</div>
        {creer ? <a href="/app">Annuler</a> : <a href="/deconnexion">Se déconnecter</a>}
      </div>
      <div className="steps" aria-label={`Étape ${step} sur 3`}>{[1, 2, 3].map((i) => <span key={i} className={i <= step ? "on" : ""} />)}</div>
      {err && <div className="err" role="alert">{err}</div>}

      {step === 1 && (
        <div style={{ display: "grid", gap: 16 }}>
          <h1 style={{ fontSize: 30 }}>Faisons connaissance</h1>
          <div className="row" style={{ flexWrap: "nowrap" }}>
            <label style={{ flex: 1 }}>Prénom<input value={prenom} onChange={(e) => setPrenom(e.target.value)} autoComplete="given-name" required /></label>
            <label style={{ flex: 1 }}>Nom<input value={nom} onChange={(e) => setNom(e.target.value)} autoComplete="family-name" /></label>
          </div>
          <h3 style={{ marginTop: 6 }}>Que souhaitez-vous faire ?</h3>
          <div className="choice">
            <button type="button" onClick={() => choose("rejoindre")} disabled={busy}>
              <b>Rejoindre un hub</b>
              <small>On m'a envoyé un lien d'invitation (entreprise, association, équipe…).</small>
            </button>
            <button type="button" onClick={() => choose("creer")} disabled={busy}>
              <b>Créer mon hub</b>
              <small>Pour mon entreprise, mon association ou moi-même. J'inviterai mon équipe ensuite.</small>
            </button>
          </div>
        </div>
      )}

      {step === 2 && !type && (
        <div style={{ display: "grid", gap: 14 }}>
          <h1 style={{ fontSize: 30 }}>Créer un hub</h1>
          <p className="lead">Pour qui créez-vous ce hub ?</p>
          <div className="choice">
            {TYPES.map((t) => (
              <button key={t.v} type="button" onClick={() => pickType(t.v)}>
                <b>{t.l}</b>
                <small>{t.d}</small>
              </button>
            ))}
          </div>
          {!creer && <button type="button" className="link" onClick={() => setStep(1)}>← Retour</button>}
        </div>
      )}

      {step === 2 && type && type !== "particulier" && (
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
                    <button key={(r.siret || r.siren || r.rna || "") + r.nom} type="button" onClick={() => { setFiche(r); setHubNom(r.nom); }}>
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
                <b>{fiche.raison || fiche.nom}</b>
                {fiche.siret && <span>SIRET {fiche.siret}</span>}
                {fiche.rna && <span>RNA {fiche.rna}</span>}
                {fiche.adresse && <span>{fiche.adresse}</span>}
                {fiche.code_naf && <span className="sub">Code activité (NAF) {fiche.code_naf}</span>}
              </div>
              <label>Nom du hub <small>(modifiable)</small><input value={hubNom} onChange={(e) => setHubNom(e.target.value)} /></label>
              <button type="button" className="link" onClick={() => setFiche(null)}>Ce n'est pas la bonne</button>
            </div>
          )}
          {manual && (
            <div className="card">
              <label>Nom<input value={q} onChange={(e) => setQ(e.target.value)} /></label>
              <button type="button" className="link" onClick={() => setManual(false)}>Revenir à la recherche</button>
            </div>
          )}
          <button className="btn solid" onClick={createOrg} disabled={busy || (!fiche && !(manual && q.trim()))}>{busy ? "Création…" : "Créer mon hub"}</button>
          <button type="button" className="link" onClick={() => setType("")}>← Changer de type</button>
        </div>
      )}

      {step === 2 && type === "particulier" && (
        <div style={{ display: "grid", gap: 14 }}>
          <h1 style={{ fontSize: 30 }}>Votre espace personnel</h1>
          <label>Nom du hub<input value={espace} onChange={(e) => setEspace(e.target.value)} /></label>
          <button className="btn solid" onClick={createOrg} disabled={busy}>{busy ? "Création…" : "Créer mon hub"}</button>
          <button type="button" className="link" onClick={() => setType("")}>← Changer de type</button>
        </div>
      )}

      {step === 3 && org && (
        <div style={{ display: "grid", gap: 14 }}>
          <div className="ok">C'est prêt : le hub <b>{org.nom}</b> est créé, et vous en êtes l'administrateur.</div>
          <a className="btn solid" href={`/app/hub/${org.id}/equipe?bienvenue=1`}>Entrer dans mon hub</a>
          <div className="card">
            <h3>Inviter mon équipe</h3>
            <p className="sub">Envoyez un lien par WhatsApp, SMS ou mail : chaque personne crée son compte et arrive directement dans {org.nom}. Vous pourrez aussi le faire plus tard depuis le hub.</p>
            <InviteShare orgId={org.id} orgNom={org.nom} />
          </div>
        </div>
      )}
    </main>
  );
}

export default function Page() {
  return <Suspense><Bienvenue /></Suspense>;
}
