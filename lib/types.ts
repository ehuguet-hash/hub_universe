export type OrgType = "entreprise" | "association" | "particulier";

export type Fiche = {
  nom: string;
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
