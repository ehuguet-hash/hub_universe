import { NextResponse, type NextRequest } from "next/server";
import { supabaseServer } from "@/lib/supabase/server";

// Annuaire officiel des entreprises (API de l'État, gratuite, sans clé) pour compléter les fiches contacts.
// Renvoie l'entreprise, son secteur d'activité et ses dirigeants (personnes physiques) pour vérifier une correspondance.
// Doc : https://recherche-entreprises.api.gouv.fr/docs/ — limite d'environ 7 requêtes par seconde.
const API = "https://recherche-entreprises.api.gouv.fr/search";

const SECTIONS: Record<string, string> = {
  A: "Agriculture, sylviculture et pêche", B: "Industries extractives", C: "Industrie manufacturière",
  D: "Énergie (électricité, gaz)", E: "Eau, déchets, dépollution", F: "Construction", G: "Commerce",
  H: "Transports et entreposage", I: "Hébergement et restauration", J: "Information et communication",
  K: "Finance et assurance", L: "Immobilier", M: "Activités spécialisées, scientifiques et techniques",
  N: "Services administratifs et de soutien", O: "Administration publique", P: "Enseignement",
  Q: "Santé humaine et action sociale", R: "Arts, spectacles et activités récréatives", S: "Autres activités de services",
  T: "Activités des ménages", U: "Organisations extraterritoriales",
};

type Dir = { nom?: string; prenoms?: string; qualite?: string; type_dirigeant?: string };
type R = {
  siren?: string; nom_complet?: string; nom_raison_sociale?: string; sigle?: string | null;
  activite_principale?: string; section_activite_principale?: string; nature_juridique?: string;
  siege?: { siret?: string; adresse?: string; nom_commercial?: string | null; liste_enseignes?: string[] | null; activite_principale?: string };
  complements?: { identifiant_association?: string | null; est_association?: boolean };
  dirigeants?: Dir[];
};

const joli = (s: string) => { const t = s.trim(); return t === t.toUpperCase() ? t.toLowerCase().replace(/(^|[\s'’-])\p{L}/gu, (m) => m.toUpperCase()) : t; };
function nomUsage(r: R) {
  const c = r.siege?.nom_commercial || r.siege?.liste_enseignes?.[0] || r.sigle;
  if (c) return joli(c);
  const full = r.nom_complet || r.nom_raison_sociale || "";
  const m = full.match(/\(([^)]+)\)\s*$/);
  return joli(m ? m[1] : full);
}

export async function GET(req: NextRequest) {
  const supabase = await supabaseServer();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "connexion" }, { status: 401 });
  const q = (req.nextUrl.searchParams.get("q") || "").trim().slice(0, 120);
  if (q.length < 3) return NextResponse.json({ results: [] });
  const url = new URL(API);
  url.searchParams.set("q", q);
  url.searchParams.set("per_page", "5");
  try {
    const res = await fetch(url, { headers: { accept: "application/json" }, next: { revalidate: 86400 } });
    if (res.status === 429) return NextResponse.json({ results: [], error: "trop_de_requetes" }, { status: 429 });
    if (!res.ok) return NextResponse.json({ results: [], error: "annuaire_indisponible" }, { status: 502 });
    const data = (await res.json()) as { results?: R[] };
    const results = (data.results || []).map((r) => {
      const sec = r.section_activite_principale || "";
      return {
        nom: nomUsage(r),
        raison: r.nom_complet || r.nom_raison_sociale || "",
        siren: r.siren || "",
        siret: r.siege?.siret || "",
        rna: r.complements?.identifiant_association || "",
        adresse: r.siege?.adresse || "",
        naf: r.siege?.activite_principale || r.activite_principale || "",
        secteur: SECTIONS[sec] || "",
        association: !!r.complements?.est_association,
        dirigeants: (r.dirigeants || []).filter((d) => d.nom).map((d) => ({ nom: d.nom || "", prenoms: d.prenoms || "", qualite: d.qualite || "" })),
      };
    });
    return NextResponse.json({ results, source: "Annuaire des entreprises (État, data.gouv.fr)" });
  } catch {
    return NextResponse.json({ results: [], error: "annuaire_indisponible" }, { status: 502 });
  }
}
