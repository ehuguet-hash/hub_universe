"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { supabaseBrowser } from "@/lib/supabase/client";
import { safeNext } from "@/lib/types";

const AppleIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M16.4 12.6c0-2.6 2.1-3.8 2.2-3.9-1.2-1.8-3.1-2-3.7-2-1.6-.2-3.1.9-3.9.9-.8 0-2-.9-3.4-.9-1.7 0-3.3 1-4.2 2.6-1.8 3.1-.5 7.7 1.3 10.2.9 1.2 1.9 2.6 3.2 2.6 1.3-.1 1.8-.8 3.3-.8 1.6 0 2 .8 3.4.8 1.4 0 2.3-1.3 3.1-2.5 1-1.4 1.4-2.8 1.4-2.9-.1 0-2.7-1-2.7-4.1zM13.9 5c.7-.9 1.2-2 1.1-3.2-1 0-2.3.7-3 1.6-.7.8-1.2 2-1.1 3.1 1.2.1 2.3-.6 3-1.5z"/></svg>
);
const GoogleIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path fill="#EA4335" d="M12 10.2v3.9h5.5c-.2 1.3-1.7 3.9-5.5 3.9-3.3 0-6-2.7-6-6.1s2.7-6.1 6-6.1c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.8 3.3 14.6 2.3 12 2.3 6.7 2.3 2.4 6.6 2.4 12s4.3 9.7 9.6 9.7c5.5 0 9.2-3.9 9.2-9.4 0-.6-.1-1.1-.2-1.6H12z"/></svg>
);

const APPLE_ON = false;

function Connexion() {
  const router = useRouter();
  const params = useSearchParams();
  const next = safeNext(params.get("next"));
  const supabase = supabaseBrowser();
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [step, setStep] = useState<"choix" | "code">("choix");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(params.get("erreur") ? "La connexion n'a pas abouti. Réessayez." : "");

  async function oauth(provider: "apple" | "google") {
    setErr("");
    const { error } = await supabase.auth.signInWithOAuth({
      provider,
      options: { redirectTo: `${location.origin}/auth/callback?next=${encodeURIComponent(next)}` },
    });
    if (error) setErr("Impossible de lancer la connexion " + (provider === "apple" ? "Apple" : "Google") + ".");
  }

  async function sendCode(e: React.FormEvent) {
    e.preventDefault();
    setErr("");
    if (!/^\S+@\S+\.\S+$/.test(email)) return setErr("Adresse mail invalide.");
    setBusy(true);
    const { error } = await supabase.auth.signInWithOtp({ email: email.trim(), options: { shouldCreateUser: true } });
    setBusy(false);
    if (error) return setErr("Envoi impossible pour le moment. Réessayez dans une minute.");
    setStep("code");
  }

  async function verify(e: React.FormEvent) {
    e.preventDefault();
    setErr("");
    setBusy(true);
    const { error } = await supabase.auth.verifyOtp({ email: email.trim(), token: code.trim(), type: "email" });
    setBusy(false);
    if (error) return setErr("Code incorrect ou expiré.");
    router.replace(next);
    router.refresh();
  }

  return (
    <main className="wrap">
      <div className="brand"><i />Hub Universe</div>
      <h1 style={{ fontSize: 34 }}>{step === "choix" ? "Bienvenue" : "Vérifiez vos mails"}</h1>
      <p className="lead">
        {step === "choix"
          ? "Connectez-vous ou créez votre compte en quelques secondes."
          : `Nous avons envoyé un code à 6 chiffres à ${email}.`}
      </p>
      {err && <div className="err" role="alert">{err}</div>}

      {step === "choix" ? (
        <>
          {/* Connexion Apple : réactivée dès que le compte Apple Developer payant est ouvert */}
          {APPLE_ON && <button className="btn apple" onClick={() => oauth("apple")}><AppleIcon />Continuer avec Apple</button>}
          <button className="btn" onClick={() => oauth("google")}><GoogleIcon />Continuer avec Google</button>
          <div className="or">ou</div>
          <form onSubmit={sendCode} style={{ display: "grid", gap: 12 }}>
            <label>
              Adresse mail
              <input type="email" inputMode="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="vous@entreprise.fr" required />
            </label>
            <button className="btn solid" disabled={busy}>{busy ? "Envoi…" : "Recevoir un code par mail"}</button>
          </form>
          <p className="sub">Pas de mot de passe à retenir.</p>
        </>
      ) : (
        <form onSubmit={verify} style={{ display: "grid", gap: 12 }}>
          <label>
            Code reçu
            <input className="code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} placeholder="••••••" autoFocus required />
          </label>
          <button className="btn solid" disabled={busy || code.length < 6}>{busy ? "Vérification…" : "Valider"}</button>
          <button type="button" className="link" onClick={() => { setStep("choix"); setCode(""); }}>Changer d'adresse mail</button>
        </form>
      )}
    </main>
  );
}

export default function Page() {
  return <Suspense><Connexion /></Suspense>;
}
