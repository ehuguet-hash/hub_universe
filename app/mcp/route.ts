import { NextResponse, type NextRequest } from "next/server";
import { anon, CORS, SITE } from "@/lib/mcp/config";

// Serveur MCP de Hub Universe (transport HTTP « streamable », réponses JSON).
// Chaque appel est authentifié par le jeton donné après l'accord de l'utilisateur (OAuth).
export const maxDuration = 30;

type Doc = { org_id: string; id: string; data: Record<string, any> };
type Hub = { id: string; nom: string };
const VERSIONS = ["2025-06-18", "2025-03-26", "2024-11-05"];

const TOOLS = [
  { name: "lister_hubs", description: "Liste les hubs (entreprises, associations, équipes) de l'utilisateur dans Hub Universe.", inputSchema: { type: "object", properties: {} }, annotations: { readOnlyHint: true } },
  { name: "lister_salles", description: "Liste les salles de réunion et les projets de l'utilisateur (dans un hub ou dans tous).", inputSchema: { type: "object", properties: { hub: { type: "string", description: "Nom ou identifiant du hub (facultatif)" } } }, annotations: { readOnlyHint: true } },
  { name: "lister_reunions", description: "Liste les réunions (passées et à venir) avec date, salle, participants et état. Utile pour « mes prochaines réunions » ou « la dernière réunion avec X ».", inputSchema: { type: "object", properties: { hub: { type: "string" }, quand: { type: "string", enum: ["a_venir", "passees", "toutes"], description: "Par défaut : toutes" }, salle: { type: "string", description: "Nom de la salle ou du projet" }, limite: { type: "number", description: "Nombre maximum (20 par défaut)" } } }, annotations: { readOnlyHint: true } },
  { name: "lire_reunion", description: "Donne le détail d'une réunion : synthèse, points abordés, décisions, tâches, participants.", inputSchema: { type: "object", properties: { id: { type: "string", description: "Identifiant de la réunion (donné par lister_reunions)" } }, required: ["id"] }, annotations: { readOnlyHint: true } },
  { name: "lister_taches", description: "Liste les tâches issues des réunions, avec responsable, échéance et état.", inputSchema: { type: "object", properties: { hub: { type: "string" }, etat: { type: "string", enum: ["a_faire", "faites", "toutes"], description: "Par défaut : a_faire" }, responsable: { type: "string" } } }, annotations: { readOnlyHint: true } },
  { name: "lister_contacts", description: "Cherche dans les contacts de l'utilisateur (nom, entreprise, mail, téléphone).", inputSchema: { type: "object", properties: { texte: { type: "string" }, hub: { type: "string" } } }, annotations: { readOnlyHint: true } },
  { name: "rechercher", description: "Recherche un mot dans les réunions (titres, synthèses, décisions, tâches) et les contacts.", inputSchema: { type: "object", properties: { texte: { type: "string" } }, required: ["texte"] }, annotations: { readOnlyHint: true } },
  { name: "ajouter_tache", description: "Ajoute une tâche à une réunion existante.", inputSchema: { type: "object", properties: { reunion_id: { type: "string" }, tache: { type: "string" }, responsable: { type: "string" }, echeance: { type: "string", description: "Ex. 15/01/2027 ou « vendredi »" } }, required: ["reunion_id", "tache"] }, annotations: { readOnlyHint: false, destructiveHint: false } },
];

const norm = (s: unknown) => String(s ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const fullName = (p: any) => [p?.prenom, p?.nom].filter(Boolean).join(" ") || p?.email || "";

function unauthorized() {
  return new NextResponse(JSON.stringify({ error: "invalid_token" }), {
    status: 401,
    headers: { ...CORS, "Content-Type": "application/json", "WWW-Authenticate": `Bearer resource_metadata="${SITE}/.well-known/oauth-protected-resource", scope="hub"` },
  });
}

export async function POST(req: NextRequest) {
  const token = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "").trim();
  if (!token) return unauthorized();
  const db = anon();
  const cache: Record<string, Doc[]> = {};
  let hubsC: Hub[] | null = null;
  const hubs = async () => {
    if (hubsC) return hubsC;
    const { data, error } = await db.rpc("mcp_hubs", { p_token: token });
    if (error) throw Object.assign(new Error("auth"), { auth: true });
    return (hubsC = (data as Hub[]) || []);
  };
  const docs = async (coll: string) => {
    if (cache[coll]) return cache[coll];
    const { data, error } = await db.rpc("mcp_docs", { p_token: token, p_coll: coll });
    if (error) throw Object.assign(new Error("auth"), { auth: true });
    return (cache[coll] = (data as Doc[]) || []);
  };
  const hubFilter = async (h?: string) => {
    const H = await hubs();
    if (!h) return { H, ids: new Set(H.map((x) => x.id)) };
    const m = H.filter((x) => x.id === h || norm(x.nom).includes(norm(h)));
    return { H, ids: new Set(m.map((x) => x.id)) };
  };

  // vérifier le jeton avant tout (même pour initialize), pour déclencher la connexion OAuth
  try { await hubs(); } catch { return unauthorized(); }

  const body = await req.json().catch(() => null);
  if (!body) return NextResponse.json({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "JSON invalide" } }, { status: 400, headers: CORS });
  const batch = Array.isArray(body) ? body : [body];
  const out: any[] = [];

  for (const msg of batch) {
    const { id, method, params } = msg || {};
    if (id === undefined || id === null) continue; // notification : pas de réponse
    const ok = (result: any) => out.push({ jsonrpc: "2.0", id, result });
    const fail = (code: number, message: string) => out.push({ jsonrpc: "2.0", id, error: { code, message } });
    try {
      if (method === "initialize") {
        const v = VERSIONS.includes(params?.protocolVersion) ? params.protocolVersion : VERSIONS[0];
        ok({ protocolVersion: v, capabilities: { tools: { listChanged: false } }, serverInfo: { name: "hub-universe", title: "Hub Universe", version: "1.0.0" },
          instructions: "Hub Universe : les réunions (synthèses, décisions, tâches), les salles de réunion et projets, et les contacts de l'utilisateur, répartis par hub. Réponds en français." });
      } else if (method === "ping") ok({});
      else if (method === "tools/list") ok({ tools: TOOLS });
      else if (method === "resources/list") ok({ resources: [] });
      else if (method === "prompts/list") ok({ prompts: [] });
      else if (method === "tools/call") {
        const r = await call(params?.name, params?.arguments || {});
        ok({ content: [{ type: "text", text: typeof r === "string" ? r : JSON.stringify(r, null, 1) }], ...(typeof r === "string" ? {} : { structuredContent: { resultat: r } }) });
      } else fail(-32601, "Méthode inconnue : " + method);
    } catch (e: any) {
      if (e?.auth) return unauthorized();
      out.push({ jsonrpc: "2.0", id, result: { isError: true, content: [{ type: "text", text: "Erreur : " + (e?.message || "inconnue") }] } });
    }
  }

  async function call(name: string, a: any): Promise<any> {
    const hubName = async (oid: string) => (await hubs()).find((h) => h.id === oid)?.nom || "";
    const salles = async () => docs("projects");
    const salleNom = async (oid: string, pid: string) => {
      const P = await salles();
      const p = P.find((x) => x.org_id === oid && x.id === pid);
      if (!p) return "";
      const par = p.data.parentId ? P.find((x) => x.org_id === oid && x.id === p.data.parentId) : null;
      return (par ? par.data.nom + " › " : "") + p.data.nom;
    };
    switch (name) {
      case "lister_hubs": return (await hubs()).map((h) => ({ id: h.id, nom: h.nom }));
      case "lister_salles": {
        const { ids } = await hubFilter(a.hub);
        const P = (await salles()).filter((p) => ids.has(p.org_id));
        return Promise.all(P.map(async (p) => ({ id: p.id, nom: p.data.nom, type: p.data.parentId ? "projet" : "salle", dans: p.data.parentId ? await salleNom(p.org_id, p.data.parentId) : undefined, hub: await hubName(p.org_id) })));
      }
      case "lister_reunions": {
        const { ids } = await hubFilter(a.hub);
        const now = Date.now(), lim = Math.min(Math.max(+a.limite || 20, 1), 100);
        let M = (await docs("meetings")).filter((m) => ids.has(m.org_id) && m.data.status !== "cancelled");
        if (a.quand === "a_venir") M = M.filter((m) => new Date(m.data.date).getTime() >= now);
        if (a.quand === "passees") M = M.filter((m) => new Date(m.data.date).getTime() < now);
        const rows = await Promise.all(M.map(async (m) => ({ id: m.id, titre: m.data.titre || "Réunion", date: m.data.date, salle: await salleNom(m.org_id, m.data.projetId), hub: await hubName(m.org_id), lieu: m.data.lieu || undefined, visio: m.data.lien?.val || undefined, participants: (m.data.participants || []).map(fullName), etat: m.data.status === "synthese" ? "synthèse disponible" : "à venir ou non enregistrée", taches_ouvertes: (m.data.todo || []).filter((t: any) => !t.done).length })));
        const f = a.salle ? rows.filter((r) => norm(r.salle).includes(norm(a.salle))) : rows;
        f.sort((x, y) => a.quand === "a_venir" ? +new Date(x.date) - +new Date(y.date) : +new Date(y.date) - +new Date(x.date));
        return f.slice(0, lim);
      }
      case "lire_reunion": {
        const m = (await docs("meetings")).find((x) => x.id === a.id);
        if (!m) return "Réunion introuvable.";
        const d = m.data;
        return { id: m.id, titre: d.titre, date: d.date, salle: await salleNom(m.org_id, d.projetId), hub: await hubName(m.org_id), lieu: d.lieu, participants: (d.participants || []).map((p: any) => ({ nom: fullName(p), role: p.role || undefined, email: p.email || undefined })), synthese: d.synthese || undefined, points: d.points, decisions: d.decisions, taches: (d.todo || []).map((t: any, i: number) => ({ n: i + 1, tache: t.tache, responsable: t.responsable, echeance: t.echeance || undefined, faite: !!t.done })) };
      }
      case "lister_taches": {
        const { ids } = await hubFilter(a.hub);
        const etat = a.etat || "a_faire", out: any[] = [];
        for (const m of (await docs("meetings")).filter((x) => ids.has(x.org_id))) {
          for (const t of m.data.todo || []) {
            if (etat === "a_faire" && t.done) continue;
            if (etat === "faites" && !t.done) continue;
            if (a.responsable && !norm(t.responsable).includes(norm(a.responsable))) continue;
            out.push({ tache: t.tache, responsable: t.responsable, echeance: t.echeance || undefined, faite: !!t.done, reunion: m.data.titre || "Réunion", reunion_id: m.id, date_reunion: m.data.date, salle: await salleNom(m.org_id, m.data.projetId) });
          }
        }
        return out.sort((x, y) => +new Date(y.date_reunion) - +new Date(x.date_reunion)).slice(0, 200);
      }
      case "lister_contacts": {
        const { ids } = await hubFilter(a.hub);
        const q = norm(a.texte);
        return (await docs("contacts")).filter((c) => ids.has(c.org_id)).map((c) => c.data)
          .filter((c) => !q || norm(JSON.stringify(c)).includes(q)).slice(0, 50)
          .map((c) => ({ nom: fullName(c), entreprise: c.entreprise || c.societe || undefined, poste: c.poste || c.role || undefined, email: c.email || undefined, telephone: c.tel || c.telephone || undefined }));
      }
      case "rechercher": {
        const q = norm(a.texte);
        if (!q) return "Indiquez un texte à chercher.";
        const M = (await docs("meetings")).filter((m) => norm([m.data.titre, m.data.synthese, JSON.stringify(m.data.decisions || []), JSON.stringify(m.data.points || []), JSON.stringify(m.data.todo || []), (m.data.motsCles || []).join(" ")].join(" ")).includes(q));
        const C = (await docs("contacts")).filter((c) => norm(JSON.stringify(c.data)).includes(q));
        return { reunions: M.slice(0, 20).map((m) => ({ id: m.id, titre: m.data.titre, date: m.data.date })), contacts: C.slice(0, 20).map((c) => ({ nom: fullName(c.data), email: c.data.email })) };
      }
      case "ajouter_tache": {
        const m = (await docs("meetings")).find((x) => x.id === a.reunion_id);
        if (!m) return "Réunion introuvable.";
        if (!a.tache || String(a.tache).length > 500) return "Tâche vide ou trop longue.";
        const data = { ...m.data, todo: [...(m.data.todo || []), { tache: String(a.tache), responsable: String(a.responsable || ""), echeance: String(a.echeance || ""), type: "faire", done: false, src: "ia" }] };
        const { data: okw, error } = await db.rpc("mcp_put_meeting", { p_token: token, p_org: m.org_id, p_id: m.id, p_data: data });
        if (error || !okw) return "La tâche n'a pas pu être ajoutée.";
        return "Tâche ajoutée à « " + (m.data.titre || "Réunion") + " ».";
      }
      default: throw new Error("outil inconnu : " + name);
    }
  }

  if (!out.length) return new NextResponse(null, { status: 202, headers: CORS });
  return NextResponse.json(Array.isArray(body) ? out : out[0], { headers: CORS });
}

export function GET() { return new NextResponse(null, { status: 405, headers: { ...CORS, Allow: "POST" } }); }
export function DELETE() { return new NextResponse(null, { status: 405, headers: CORS }); }
export function OPTIONS() { return new NextResponse(null, { status: 204, headers: CORS }); }
