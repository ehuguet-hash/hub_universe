import { createClient } from "@supabase/supabase-js";

// Connecteur IA (MCP) de Hub Universe : réglages communs
export const SITE = "https://www.hub-universe.fr";
export const MCP_URL = SITE + "/mcp";

// Adresses de retour autorisées : uniquement les assistants IA reconnus
const OK_REDIRECT = [/^https:\/\/(www\.)?claude\.ai\//, /^https:\/\/(www\.)?claude\.com\//, /^https:\/\/(www\.)?chatgpt\.com\//, /^https:\/\/chat\.openai\.com\//, /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?\//];
export const redirectOk = (u: string | null) => !!u && OK_REDIRECT.some((r) => r.test(u));

export const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Authorization, Content-Type, Mcp-Session-Id, Mcp-Protocol-Version",
  "Access-Control-Expose-Headers": "WWW-Authenticate, Mcp-Session-Id",
};

// Client sans session : toutes les vérifications se font dans les fonctions de la base (jetons hachés)
export const anon = () => createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, { auth: { persistSession: false, autoRefreshToken: false } });

export const authMeta = () => ({
  issuer: SITE,
  authorization_endpoint: SITE + "/oauth/authorize",
  token_endpoint: SITE + "/oauth/token",
  registration_endpoint: SITE + "/oauth/register",
  response_types_supported: ["code"],
  grant_types_supported: ["authorization_code", "refresh_token"],
  code_challenge_methods_supported: ["S256"],
  token_endpoint_auth_methods_supported: ["none"],
  scopes_supported: ["hub"],
});
export const resourceMeta = () => ({ resource: MCP_URL, authorization_servers: [SITE], scopes_supported: ["hub"], bearer_methods_supported: ["header"], resource_name: "Hub Universe" });
