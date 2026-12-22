export type OrgType = "entreprise" | "association" | "particulier";

export type Fiche = {
  nom: string;
  raison?: string | null;
  siren?: string | null;
  siret?: string | null;
  rna?: string | null;
  adresse?: string | null;
  code_naf?: string | null;
  activite?: string | null;
};

// Évite les redirections vers un autre site après connexion
export function safeNext(next: string | null | undefined, fallback = "/app") {
  if (!next || !next.startsWith("/") || next.startsWith("//")) return fallback;
  return next;
}

export const ROLE_LABEL: Record<string, string> = { admin: "Administrateur", membre: "Membre", invite: "Invité" };

export const TYPE_LABEL: Record<string, string> = { entreprise: "Entreprise", association: "Association", particulier: "Espace personnel" };

export function initials(s: string | null | undefined) {
  const w = (s || "").trim().split(/\s+/).filter(Boolean);
  return ((w[0]?.[0] || "") + (w[1]?.[0] || w[0]?.[1] || "")).toUpperCase() || "?";
}

// Accepte un lien complet (https://…/invitation/abc) ou le code seul
export function tokenFromLink(s: string) {
  const t = s.trim();
  const m = t.match(/invitation\/([A-Za-z0-9]+)/);
  if (m) return m[1];
  return /^[A-Za-z0-9]{20,}$/.test(t) ? t : null;
}
