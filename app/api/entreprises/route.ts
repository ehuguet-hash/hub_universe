import { NextResponse, type NextRequest } from "next/server";
import type { Fiche } from "@/lib/types";

// Recherche dans l'annuaire public des entreprises et associations (API de l'État, gratuite, sans clé).
// Doc : https://recherche-entreprises.api.gouv.fr/docs/ — champs à revérifier lors de la mise en service.
const API = "https://recherche-entreprises.api.gouv.fr/search";

type Result = {
  siren?: string;
  nom_complet?: string;
  nom_raison_sociale?: string;
  activite_principale?: string;
  siege?: { siret?: string; adresse?: string; activite_principale?: string };
  complements?: { identifiant_association?: string | null };
};

export async function GET(req: NextRequest) {
  const q = (req.nextUrl.searchParams.get("q") || "").trim();
  const type = req.nextUrl.searchParams.get("type");
  if (q.length < 3) return NextResponse.json({ results: [] });

  const url = new URL(API);
  // Un SIRET (14 chiffres) se cherche par son SIREN (9 premiers chiffres)
  const digits = q.replace(/\s/g, "");
  url.searchParams.set("q", /^\d{14}$/.test(digits) ? digits.slice(0, 9) : q);
  url.searchParams.set("per_page", "6");
  url.searchParams.set("page", "1");
  if (type === "association") url.searchParams.set("est_association", "true");

  try {
    const res = await fetch(url, { headers: { accept: "application/json" }, next: { revalidate: 3600 } });
    if (!res.ok) return NextResponse.json({ results: [], error: "annuaire_indisponible" }, { status: 502 });
    const data = (await res.json()) as { results?: Result[] };
    const results: Fiche[] = (data.results || []).map((r) => ({
      nom: r.nom_complet || r.nom_raison_sociale || "",
      siren: r.siren || null,
      siret: r.siege?.siret || null,
      rna: r.complements?.identifiant_association || null,
      adresse: r.siege?.adresse || null,
      code_naf: r.siege?.activite_principale || r.activite_principale || null,
      activite: null,
    }));
    return NextResponse.json({ results: results.filter((r) => r.nom) });
  } catch {
    return NextResponse.json({ results: [], error: "annuaire_indisponible" }, { status: 502 });
  }
}
