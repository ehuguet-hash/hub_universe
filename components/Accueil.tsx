"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";

// Page d'accueil publique de Hub Universe : présentation, jumeau digital, formules, inscription.
const PLANS = [
  { k: "gratuit", t: "Gratuit", m: 0, c: "#1f9d63", acc: "Pour essayer", L: ["Votre agenda connecté", "3 réunions dictées par mois, avec synthèse et tâches", "Partager vos comptes rendus avec vos collègues"], non: ["Pas d'invitation dans un hub", "Pas de boîte mail, de Drive ni d'IA connectés"] },
  { k: "pro", t: "Pro", m: 7.99, c: "#2563eb", acc: "Pour travailler en équipe", L: ["Réunions illimitées", "Boîte mail, Drive et votre IA connectés", "Équipe, salles partagées, management", "Messages, visio, fichiers"], non: ["Sans jumeau digital"] },
  { k: "jumeau", t: "Pro + Jumeau digital", m: 14.9, c: "#7c3aed", acc: "La vraie différence", star: true, L: ["Tout Pro", "Votre jumeau digital, qui répond à votre place", "Qui parle ? (reconnaissance des voix)", "Synthèse de vos appels"], non: [] },
];
const eur = (n: number) => n.toLocaleString("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const prix = (m: number, an: boolean) => (!m ? "0 €" : an ? `${eur(Math.round(m * 12 * 0.9 * 100) / 100)} € / an` : `${eur(m)} € / mois`);

function Ciel() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current!, x = c.getContext("2d")!;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let w = 0, h = 0, raf = 0, vis = true;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const stars = Array.from({ length: 160 }, () => ({ x: Math.random(), y: Math.random(), r: Math.random() * 1.3 + 0.2, p: Math.random() * 6.28 }));
    const COLS = ["#b8f5d0", "#ffd166", "#a0c4ff", "#cdb4db", "#9bf6ff"];
    const planets = Array.from({ length: 5 }, (_, i) => ({ orbit: 0.2 + i * 0.09, speed: (0.00014 + Math.random() * 0.0002) * (i % 2 ? -1 : 1), a: Math.random() * 6.28, size: 3 + Math.random() * 4, col: COLS[i] }));
    const size = () => { w = c.clientWidth; h = c.clientHeight; c.width = w * dpr; c.height = h * dpr; x.setTransform(dpr, 0, 0, dpr, 0, 0); };
    size();
    const ro = new ResizeObserver(size); ro.observe(c);
    const io = new IntersectionObserver(([e]) => { vis = e.isIntersecting; if (vis && !still) { cancelAnimationFrame(raf); raf = requestAnimationFrame(draw); } });
    io.observe(c);
    function draw(t: number) {
      x.clearRect(0, 0, w, h);
      for (const s of stars) { x.globalAlpha = 0.3 + 0.6 * Math.abs(Math.sin(s.p + t * 0.0008)); x.fillStyle = "#fff"; x.beginPath(); x.arc(s.x * w, s.y * h, s.r, 0, 6.28); x.fill(); }
      x.globalAlpha = 1;
      const cx = w * 0.72, cy = h * 0.52, R = Math.min(w, h);
      for (const p of planets) {
        const rx = p.orbit * R * 1.3, ry = p.orbit * R * 0.45;
        x.strokeStyle = "rgba(184,245,208,.09)"; x.lineWidth = 1; x.beginPath(); x.ellipse(cx, cy, rx, ry, -0.32, 0, 6.28); x.stroke();
        const a = p.a + t * p.speed, ca = Math.cos(-0.32), sa = Math.sin(-0.32), px = Math.cos(a) * rx, py = Math.sin(a) * ry;
        const X = cx + px * ca - py * sa, Y = cy + px * sa + py * ca;
        const g = x.createRadialGradient(X, Y, 0, X, Y, p.size * 4); g.addColorStop(0, p.col); g.addColorStop(1, "rgba(0,0,0,0)");
        x.fillStyle = g; x.beginPath(); x.arc(X, Y, p.size * 4, 0, 6.28); x.fill();
        x.fillStyle = p.col; x.beginPath(); x.arc(X, Y, p.size, 0, 6.28); x.fill();
      }
      const g = x.createRadialGradient(cx, cy, 0, cx, cy, 80); g.addColorStop(0, "rgba(184,245,208,.5)"); g.addColorStop(1, "rgba(184,245,208,0)");
      x.fillStyle = g; x.beginPath(); x.arc(cx, cy, 80, 0, 6.28); x.fill();
      if (!still && vis) raf = requestAnimationFrame(draw);
    }
    raf = requestAnimationFrame(draw);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); };
  }, []);
  return <canvas ref={ref} className="lp-sky" aria-hidden="true" />;
}

export default function Accueil({ assets }: { assets: { js: string; css: string } }) {
  const [an, setAn] = useState(false);
  const [hs, setHs] = useState(2);
  const [taux, setTaux] = useState(35);
  const val = Math.round(hs * 4.3 * taux);
  const choisir = (k: string) => { try { localStorage.setItem("hu.formule", JSON.stringify({ k, an })); } catch {} };

  // L'appli se télécharge en avance, pendant la lecture de la page : elle s'ouvre tout de suite après l'inscription
  useEffect(() => {
    const t = setTimeout(() => {
      for (const [href, as] of [[assets.css, "style"], [assets.js, "script"]]) {
        const l = document.createElement("link"); l.rel = "prefetch"; l.href = href; l.as = as; document.head.append(l);
      }
    }, 1500);
    return () => clearTimeout(t);
  }, [assets]);

  return (
    <div className="lp">
      <header className="lp-nav">
        <a href="#haut" className="lp-brand"><span className="lp-logo" aria-hidden="true"><i /></span>Hub Universe</a>
        <nav aria-label="Sections">
          <a href="#comment">Comment ça marche</a><a href="#jumeau">Le jumeau</a><a href="#formules">Formules</a>
        </nav>
        <div className="lp-navr">
          <Link href="/connexion" className="lp-lnk">Se connecter</Link>
          <Link href="/connexion" className="lp-cta sm" onClick={() => choisir("gratuit")}>Créer mon compte</Link>
        </div>
      </header>

      <section className="lp-hero" id="haut">
        <Ciel />
        <div className="lp-in">
          <p className="lp-kick">Vos réunions, vos tâches, votre jumeau</p>
          <h1>Votre travail, enfin rangé tout seul.</h1>
          <p className="lp-sub">Enregistrez une réunion : la synthèse et la to-do list arrivent toutes seules. Connectez vos outils : tout se range dans le bon projet. Et créez votre jumeau digital, qui répond pour vous quand vous n&apos;êtes pas là.</p>
          <div className="lp-btns">
            <Link href="/connexion" className="lp-cta" onClick={() => choisir("gratuit")}>Commencer gratuitement</Link>
            <a href="#formules" className="lp-ghost">Voir les formules</a>
          </div>
          <p className="lp-note">Gratuit pour commencer · sans carte bancaire · données hébergées en Europe</p>
          <p className="lp-pc">💻 L&apos;inscription est plus confortable sur un ordinateur : vous connecterez vos outils sur un grand écran, puis vous retrouverez tout sur votre téléphone.</p>
        </div>
      </section>

      <section className="lp-sec" id="comment">
        <p className="lp-kick dk">Comment ça marche</p>
        <h2>Trois gestes, et votre travail se range.</h2>
        <div className="lp-steps">
          {[["1", "Touchez « Enregistrer »", "Pendant une réunion, un appel ou une idée qui passe. Le texte s'écrit en direct."], ["2", "La synthèse arrive", "Décisions, chiffres clés et ce qu'il faut retenir, en quelques secondes."], ["3", "Les tâches sont prêtes", "Avec un responsable, une échéance et des rappels. Rangées dans le bon projet."]].map(([n, t, s]) => (
            <div key={n} className="lp-step"><b>{n}</b><strong>{t}</strong><span>{s}</span></div>
          ))}
        </div>
        <div className="lp-feat">
          {[["🎙", "Enregistrer", "Réunions, appels, idées : le texte s'écrit pendant que vous parlez."], ["📝", "Synthèse", "Les décisions, les chiffres et la to-do list, sans rien rédiger."], ["🪐", "Ranger", "Vos salles et vos projets en un univers, chaque réunion à sa place."], ["🔗", "Connecter", "Agenda, boîte mail, Drive et votre IA : tout arrive au bon endroit."]].map(([i, t, s]) => (
            <div key={t} className="lp-card"><span className="lp-ic">{i}</span><strong>{t}</strong><span>{s}</span></div>
          ))}
        </div>
      </section>

      <section className="lp-sec lp-why">
        <p className="lp-kick dk">Pourquoi connecter vos outils</p>
        <h2>Chaque connexion vous fait gagner du temps.</h2>
        <div className="lp-feat">
          {[["📅", "Votre agenda", "Chaque rendez-vous devient une réunion prête à enregistrer, avec les bons participants."], ["✉️", "Votre boîte mail", "Les mails importants arrivent résumés, avec leurs pièces jointes, dans le bon projet. En lecture seule."], ["📁", "Un dossier Drive", "Les pièces jointes et les documents se rangent au même endroit que les réunions."], ["✨", "Votre IA", "Demandez à Claude ou ChatGPT : « Qu'a-t-on décidé sur le festival ? » Il répond avec vos comptes rendus."]].map(([i, t, s]) => (
            <div key={t} className="lp-card"><span className="lp-ic">{i}</span><strong>{t}</strong><span>{s}</span></div>
          ))}
        </div>
      </section>

      <section className="lp-sec lp-ju" id="jumeau">
        <p className="lp-kick">La vraie différence</p>
        <h2>Votre jumeau digital répond quand vous n&apos;êtes pas là.</h2>
        <p className="lp-sub2">Il apprend votre façon de travailler : vos projets, vos méthodes, vos décisions. Vos collègues lui posent leurs questions, il répond comme vous le feriez, et vous gardez la main sur ce qu&apos;il partage.</p>
        <div className="lp-feat">
          {[["🗣", "Il répond à votre place", "« On part sur quel prestataire ? » : il donne votre réponse probable, marquée comme telle."], ["📋", "Il prépare vos réunions", "L'ordre du jour, les points en suspens, ce qui a été décidé la dernière fois."], ["🧠", "Il garde la mémoire", "Vos méthodes et vos choix ne partent pas en vacances avec vous."], ["📄", "Votre CV, toujours à jour", "Votre présentation se construit à partir de ce qu'il sait de vous."]].map(([i, t, s]) => (
            <div key={t} className="lp-card ju"><span className="lp-ic">{i}</span><strong>{t}</strong><span>{s}</span></div>
          ))}
        </div>
        <div className="lp-calc">
          <h3>Ce qu&apos;il vous fait gagner</h3>
          <label><span>Temps gagné par semaine</span><input type="range" min={1} max={10} value={hs} onChange={(e) => setHs(+e.target.value)} aria-label="Temps gagné par semaine" /><output>{hs} h</output></label>
          <label><span>Valeur de votre heure</span><input type="range" min={15} max={150} step={5} value={taux} onChange={(e) => setTaux(+e.target.value)} aria-label="Valeur de votre heure" /><output>{taux} €</output></label>
          <p className="lp-val"><b>{val.toLocaleString("fr-FR")} €</b> de temps gagné par mois, pour 14,90 € : <b>{Math.max(1, Math.round(val / 14.9))} fois</b> son prix.</p>
        </div>
      </section>

      <section className="lp-sec" id="formules">
        <p className="lp-kick dk">Formules</p>
        <h2>Commencez gratuitement, passez à la suite quand vous en avez besoin.</h2>
        <div className="lp-sw" role="group" aria-label="Paiement">
          <button type="button" className={!an ? "on" : ""} aria-pressed={!an} onClick={() => setAn(false)}>Au mois</button>
          <button type="button" className={an ? "on" : ""} aria-pressed={an} onClick={() => setAn(true)}>À l&apos;année · −10 %</button>
        </div>
        <div className="lp-plans">
          {PLANS.map((P) => (
            <div key={P.k} className={"lp-plan" + (P.star ? " star" : "")} style={{ ["--pc" as string]: P.c }}>
              {P.star && <span className="lp-tag">La plus utile</span>}
              <small>{P.acc}</small>
              <strong>{P.t}</strong>
              <b>{prix(P.m, an)}</b>
              {an && P.m > 0 && <em>soit {eur(Math.round(P.m * 0.9 * 100) / 100)} € par mois</em>}
              <ul>{P.L.map((x) => <li key={x}>{x}</li>)}{P.non.map((x) => <li key={x} className="no">{x}</li>)}</ul>
              <Link href="/connexion" className={P.star ? "lp-cta" : "lp-ghost dk"} onClick={() => choisir(P.k)}>{P.m ? `Choisir ${P.t}` : "Commencer gratuitement"}</Link>
            </div>
          ))}
        </div>
        <p className="lp-small">Sans engagement. Vous changez de formule quand vous voulez.</p>
      </section>

      <section className="lp-sec lp-trust">
        {[["🔒", "Vos données vous appartiennent", "Hébergées en Europe, jamais revendues. Vous exportez ou supprimez tout en un clic."], ["👁", "Vous gardez la main", "Réunions privées ou partagées, jumeau ouvert ou fermé : c'est vous qui décidez."], ["⚡", "Rapide partout", "Sur ordinateur, tablette et téléphone, et installable comme une application."]].map(([i, t, s]) => (
          <div key={t}><span className="lp-ic">{i}</span><strong>{t}</strong><span>{s}</span></div>
        ))}
      </section>

      <section className="lp-end">
        <h2>Prêt à ranger votre travail tout seul ?</h2>
        <Link href="/connexion" className="lp-cta" onClick={() => choisir("gratuit")}>Créer mon compte gratuitement</Link>
      </section>

      <footer className="lp-foot">
        <span>© {new Date().getFullYear()} Hub Universe</span>
        <nav aria-label="Informations légales"><a href="/mentions-legales">Mentions légales</a><a href="/cgu">CGU</a><a href="/confidentialite">Confidentialité</a><a href="mailto:contact@hub-universe.fr">Contact</a></nav>
      </footer>

      <style>{`
        html{scroll-behavior:smooth}
        .lp section[id]{scroll-margin-top:70px}
        .lp{--g:#b8f5d0;background:var(--bg);color:var(--ink);font-family:Inter,system-ui,sans-serif;min-height:100dvh}
        .lp-nav{position:sticky;top:0;z-index:10;display:flex;align-items:center;justify-content:space-between;gap:16px;padding:12px max(20px,env(safe-area-inset-left));background:rgba(4,10,8,.82);backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);color:#f2f5f3;border-bottom:1px solid rgba(184,245,208,.12)}
        .lp-brand{display:flex;align-items:center;gap:10px;font:700 18px "Space Grotesk",sans-serif;color:inherit;text-decoration:none}
        .lp-logo{width:30px;height:30px;border-radius:50%;background:#111;display:grid;place-items:center;box-shadow:0 0 0 3px var(--g)}
        .lp-logo i::after{content:"";display:block;width:7px;height:11px;border-radius:5px;border:2.5px solid var(--g)}
        .lp-nav nav{display:flex;gap:22px}.lp-nav nav a{color:#c9d6cf;text-decoration:none;font-size:15px}.lp-nav nav a:hover{color:var(--g)}
        .lp-navr{display:flex;align-items:center;gap:14px}.lp-lnk{color:#f2f5f3;text-decoration:none;font-weight:600;font-size:15px}
        .lp-cta{display:inline-flex;align-items:center;justify-content:center;min-height:52px;padding:0 24px;border-radius:999px;background:var(--g);color:#0b0b0b;font-weight:700;text-decoration:none;font-size:16px;transition:transform .15s,box-shadow .15s;box-shadow:0 6px 24px rgba(184,245,208,.25)}
        .lp-cta:hover{transform:translateY(-2px)}.lp-cta.sm{min-height:42px;padding:0 18px;font-size:15px}
        .lp-ghost{display:inline-flex;align-items:center;justify-content:center;min-height:52px;padding:0 24px;border-radius:999px;border:1.5px solid rgba(255,255,255,.35);color:#f2f5f3;font-weight:600;text-decoration:none}
        .lp-ghost.dk{border-color:var(--line);color:var(--ink)}
        .lp-hero{position:relative;overflow:hidden;min-height:min(88vh,820px);display:flex;align-items:center;background:radial-gradient(120% 90% at 70% 50%,#10261d 0,#07110d 45%,#030605 100%);color:#f2f5f3}
        .lp-sky{position:absolute;inset:0;width:100%;height:100%}
        .lp-in{position:relative;width:min(1120px,100%);margin:0 auto;padding:72px 24px;display:grid;gap:20px;max-width:1120px}
        .lp-in>*{max-width:640px}
        .lp-kick{margin:0;color:var(--g);font-weight:700;font-size:13px;letter-spacing:.08em;text-transform:uppercase}.lp-kick.dk{color:#1f9d63}
        .lp-hero h1{font:700 clamp(40px,7vw,76px)/1.02 "Space Grotesk",sans-serif;letter-spacing:-.03em;margin:0}
        .lp-sub{margin:0;font-size:clamp(17px,2vw,20px);line-height:1.55;color:#c2d0c8}
        .lp-btns{display:flex;gap:12px;flex-wrap:wrap}.lp-note{margin:0;color:#8ea097;font-size:14px}
        .lp-pc{display:none;margin:0;padding:12px 14px;border-radius:14px;background:rgba(160,196,255,.1);border:1px solid rgba(160,196,255,.3);color:#d6e4ff;font-size:14px}
        .lp-sec{width:min(1120px,100%);margin:0 auto;padding:88px 24px 0;display:grid;gap:22px}
        .lp-sec h2,.lp-end h2{font:700 clamp(28px,4.4vw,44px)/1.1 "Space Grotesk",sans-serif;letter-spacing:-.02em;margin:0;max-width:22ch}
        .lp-steps{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:14px}
        .lp-step{display:grid;gap:6px;padding:22px;border-radius:22px;background:color-mix(in srgb,#1f9d63 8%,var(--bg));border:1px solid var(--line)}
        .lp-step b{display:grid;place-items:center;width:38px;height:38px;border-radius:12px;background:#1f9d63;color:#fff;font-size:17px}
        .lp-step strong{font-size:18px}.lp-step span,.lp-card span:last-child,.lp-trust span:last-child{color:var(--mute);line-height:1.5}
        .lp-feat{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:14px}
        .lp-card{display:grid;gap:6px;align-content:start;padding:22px;border-radius:22px;border:1px solid var(--line);background:var(--bg);transition:transform .2s,box-shadow .2s}
        .lp-card:hover{transform:translateY(-3px);box-shadow:0 14px 40px rgba(0,0,0,.08)}
        .lp-card strong{font-size:17px}.lp-ic{font-size:28px}
        .lp-ju{margin-top:88px;padding:72px max(24px,calc((100% - 1072px) / 2));width:100%;max-width:none;background:linear-gradient(160deg,#160b2e,#0b1230 60%,#07110d);color:#f1edff}
        .lp-ju .lp-kick{color:#cdb4ff}.lp-sub2{margin:0;font-size:18px;line-height:1.6;color:#cfc6ee;max-width:62ch}
        .lp-card.ju{background:rgba(255,255,255,.05);border-color:rgba(205,180,255,.18);color:#f1edff}.lp-card.ju span:last-child{color:#bdb3df}
        .lp-calc{display:grid;gap:12px;padding:24px;border-radius:22px;background:rgba(255,255,255,.06);border:1px solid rgba(205,180,255,.2)}
        .lp-calc h3{font-size:20px;margin:0}.lp-calc label{display:grid;grid-template-columns:200px 1fr 60px;gap:12px;align-items:center;font-size:15px}
        .lp-calc input{accent-color:#a78bfa}.lp-calc output{text-align:right;font-weight:700}
        .lp-val{margin:4px 0 0;font-size:18px}.lp-val b{color:#cdb4ff}
        .lp-sw{display:inline-flex;gap:4px;padding:4px;border-radius:999px;background:var(--soft);justify-self:start}
        .lp-sw button{border:0;background:none;color:var(--ink);font:600 15px Inter,sans-serif;padding:10px 18px;border-radius:999px;cursor:pointer}
        .lp-sw button.on{background:var(--bg);box-shadow:0 1px 6px rgba(0,0,0,.12)}
        .lp-plans{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:16px;align-items:stretch}
        .lp-plan{position:relative;display:grid;gap:10px;align-content:start;grid-template-rows:auto auto auto auto 1fr auto;padding:24px;border-radius:24px;border:1.5px solid var(--line);border-top:6px solid var(--pc);background:var(--bg)}
        .lp-plan.star{border-color:var(--pc);background:color-mix(in srgb,var(--pc) 7%,var(--bg));box-shadow:0 18px 50px color-mix(in srgb,var(--pc) 22%,transparent)}
        .lp-plan small{color:var(--mute);font-weight:600}.lp-plan strong{font-size:20px}
        .lp-plan b{font:700 30px "Space Grotesk",sans-serif;color:var(--pc)}.lp-plan em{color:var(--mute);font-style:normal;font-size:13px;margin-top:-6px}
        .lp-plan ul{margin:0;padding-left:18px;display:grid;gap:7px;line-height:1.45;align-content:start}.lp-plan li.no{color:var(--mute);list-style:"– "}
        .lp-plan .lp-cta{box-shadow:none;background:var(--pc);color:#fff}
        .lp-tag{position:absolute;top:-13px;right:16px;background:var(--pc);color:#fff;font-size:12px;font-weight:700;padding:5px 12px;border-radius:999px}
        .lp-small{margin:0;color:var(--mute);font-size:14px}
        .lp-trust{grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:18px}
        .lp-trust>div{display:grid;gap:6px}.lp-trust strong{font-size:17px}
        .lp-end{width:min(1120px,100%);margin:96px auto 0;padding:56px 24px;display:grid;justify-items:center;gap:22px;text-align:center;border-radius:28px;background:radial-gradient(120% 120% at 50% 0,#10261d,#030605);color:#f2f5f3}
        .lp-end h2{max-width:none}
        .lp-foot{width:min(1120px,100%);margin:0 auto;display:flex;justify-content:space-between;flex-wrap:wrap;gap:12px;padding:32px 24px calc(28px + env(safe-area-inset-bottom));color:var(--mute);font-size:14px}
        .lp-foot nav{display:flex;gap:18px;flex-wrap:wrap}.lp-foot a{color:var(--mute);text-decoration:none}.lp-foot a:hover{color:var(--ink)}
        @media(max-width:860px){.lp-nav nav{display:none}.lp-lnk{font-size:14px}.lp-navr{gap:10px}.lp-cta.sm{padding:0 14px;font-size:14px;min-height:40px}.lp-brand{font-size:16px}.lp-pc{display:block}.lp-calc label{grid-template-columns:1fr 60px}.lp-calc label span{grid-column:1/-1}.lp-sec{padding-top:64px}.lp-hero{min-height:auto}.lp-in{padding:56px 20px}}
        .lp-brand,.lp-lnk,.lp-cta{white-space:nowrap}
        @media(max-width:520px){.lp-navr .lp-cta.sm{display:none}.lp-lnk{border:1.5px solid rgba(184,245,208,.45);border-radius:999px;padding:8px 14px}}
      `}</style>
    </div>
  );
}
