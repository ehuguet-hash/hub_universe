"use client";

import { useEffect, useRef } from "react";

// Page d'attente « Hub Universe — en cours de construction » : un petit univers animé
export default function Construction() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const c = ref.current!;
    const x = c.getContext("2d")!;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let w = 0, h = 0, raf = 0;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const stars = Array.from({ length: 220 }, () => ({ x: Math.random(), y: Math.random(), r: Math.random() * 1.4 + 0.2, p: Math.random() * 6.28 }));
    const COLS = ["#b8f5d0", "#ffd166", "#a0c4ff", "#ff6b4a", "#cdb4db", "#9bf6ff"];
    const planets = Array.from({ length: 7 }, (_, i) => ({ orbit: 0.16 + i * 0.075, speed: (0.00016 + Math.random() * 0.00022) * (i % 2 ? -1 : 1), a: Math.random() * 6.28, size: 3 + Math.random() * 5, col: COLS[i % COLS.length] }));

    const size = () => { w = c.clientWidth; h = c.clientHeight; c.width = w * dpr; c.height = h * dpr; x.setTransform(dpr, 0, 0, dpr, 0, 0); };
    size();
    const ro = new ResizeObserver(size); ro.observe(c);

    const draw = (t: number) => {
      x.clearRect(0, 0, w, h);
      for (const s of stars) {
        x.globalAlpha = 0.35 + 0.65 * Math.abs(Math.sin(s.p + t * 0.0009));
        x.fillStyle = "#fff"; x.beginPath(); x.arc(s.x * w, s.y * h, s.r, 0, 6.28); x.fill();
      }
      x.globalAlpha = 1;
      const cx = w / 2, cy = h * 0.5, R = Math.min(w, h);
      for (const p of planets) {
        const rx = p.orbit * R * 1.25, ry = p.orbit * R * 0.42;
        x.strokeStyle = "rgba(184,245,208,.10)"; x.lineWidth = 1;
        x.beginPath(); x.ellipse(cx, cy, rx, ry, -0.32, 0, 6.28); x.stroke();
        const a = p.a + t * p.speed, ca = Math.cos(-0.32), sa = Math.sin(-0.32);
        const px = Math.cos(a) * rx, py = Math.sin(a) * ry;
        const X = cx + px * ca - py * sa, Y = cy + px * sa + py * ca;
        const g = x.createRadialGradient(X, Y, 0, X, Y, p.size * 4);
        g.addColorStop(0, p.col); g.addColorStop(1, "rgba(0,0,0,0)");
        x.fillStyle = g; x.beginPath(); x.arc(X, Y, p.size * 4, 0, 6.28); x.fill();
        x.fillStyle = p.col; x.beginPath(); x.arc(X, Y, p.size, 0, 6.28); x.fill();
      }
      const pulse = 1 + 0.06 * Math.sin(t * 0.002);
      const g = x.createRadialGradient(cx, cy, 0, cx, cy, 70 * pulse);
      g.addColorStop(0, "rgba(184,245,208,.55)"); g.addColorStop(1, "rgba(184,245,208,0)");
      x.fillStyle = g; x.beginPath(); x.arc(cx, cy, 70 * pulse, 0, 6.28); x.fill();
      if (!still) raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); };
  }, []);

  return (
    <main className="cs">
      <canvas ref={ref} className="cs-sky" aria-hidden="true" />
      <div className="cs-in">
        <div className="cs-logo" aria-hidden="true"><i /></div>
        <h1>Hub Universe</h1>
        <p className="cs-tag">Vos équipes, vos réunions et vos décisions, réunies dans un même univers.</p>
        <p className="cs-wip"><span className="cs-dot" />En cours de construction</p>
      </div>
      <footer className="cs-foot">
        <span>© {new Date().getFullYear()} Hub Universe</span>
        <a href="/mentions-legales">Mentions légales</a>
        <a href="/confidentialite">Confidentialité</a>
        <a href="/connexion">Accès membres</a>
      </footer>
      <style>{`
        .cs{position:fixed;inset:0;background:radial-gradient(120% 90% at 50% 45%,#10261d 0,#07110d 45%,#030605 100%);color:#f2f5f3;overflow:hidden;display:grid;place-items:center;font-family:Inter,system-ui,sans-serif}
        .cs-sky{position:absolute;inset:0;width:100%;height:100%}
        .cs-in{position:relative;text-align:center;padding:24px;display:grid;justify-items:center;gap:14px;max-width:640px}
        .cs-logo{width:84px;height:84px;border-radius:50%;background:#111;display:grid;place-items:center;box-shadow:0 0 0 6px #b8f5d0,0 0 60px rgba(184,245,208,.45)}
        .cs-logo i::after{content:"";display:block;width:18px;height:28px;border-radius:10px;border:4px solid #b8f5d0}
        .cs h1{font-family:"Space Grotesk",system-ui,sans-serif;font-weight:700;font-size:clamp(44px,9vw,92px);line-height:1;letter-spacing:-.03em;margin:8px 0 0}
        .cs-tag{margin:0;font-size:clamp(16px,2.2vw,19px);color:#b9c8c0;max-width:34ch}
        .cs-wip{margin:10px 0 0;display:inline-flex;align-items:center;gap:10px;padding:10px 18px;border-radius:999px;border:1px solid rgba(184,245,208,.35);background:rgba(184,245,208,.08);font-weight:600;letter-spacing:.02em}
        .cs-dot{width:9px;height:9px;border-radius:50%;background:#b8f5d0;box-shadow:0 0 0 0 rgba(184,245,208,.7);animation:csp 1.8s infinite}
        @keyframes csp{70%{box-shadow:0 0 0 12px rgba(184,245,208,0)}100%{box-shadow:0 0 0 0 rgba(184,245,208,0)}}
        .cs-foot{position:absolute;bottom:0;left:0;right:0;display:flex;justify-content:space-between;padding:16px 22px calc(16px + env(safe-area-inset-bottom));font-size:13px;color:#7f8f87}
        .cs-foot a{color:#7f8f87;text-decoration:none}.cs-foot a:hover{color:#b8f5d0}
        @media (prefers-reduced-motion:reduce){.cs-dot{animation:none}}
      `}</style>
    </main>
  );
}
