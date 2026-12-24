"use client";
import { useState } from "react";

// Bouton menu (demi-cercle à droite) de la page « Mes hubs »
export default function HubsMenu() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className="sidefab" aria-label="Menu" onClick={() => setOpen(true)}>
        <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="3.5" y="3.5" width="7" height="7" rx="2.4" /><rect x="13.5" y="3.5" width="7" height="7" rx="2.4" /><rect x="3.5" y="13.5" width="7" height="7" rx="2.4" /><rect x="13.5" y="13.5" width="7" height="7" rx="3.5" fillOpacity=".55" /></svg>
      </button>
      {open && (
        <div className="hmenu" role="dialog" aria-modal="true" aria-label="Menu" onClick={(e) => { if (e.target === e.currentTarget) setOpen(false); }}>
          <div className="hsheet">
            <div className="hstop"><small>Hub Universe</small><button type="button" aria-label="Fermer" onClick={() => setOpen(false)}>×</button></div>
            <a href="/rejoindre">🔗 Rejoindre un hub</a>
            <a href="/bienvenue?creer=1">＋ Créer un hub</a>
            <a href="/deconnexion">↩ Se déconnecter</a>
            <span className="hsall">Tous mes hubs</span>
          </div>
        </div>
      )}
    </>
  );
}
