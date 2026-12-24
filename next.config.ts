import type { NextConfig } from "next";

// Les fichiers de l'appli (/hub-app/app.<empreinte>.js|css) changent de nom à chaque version :
// le navigateur peut les garder en cache pour toujours.
const nextConfig: NextConfig = {
  async headers() {
    return [{ source: "/hub-app/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }] }];
  },
  // Connecteur IA (MCP) : adresses standard de découverte OAuth
  async rewrites() {
    return [
      { source: "/.well-known/oauth-authorization-server", destination: "/api/oauth/meta" },
      { source: "/.well-known/oauth-authorization-server/:path*", destination: "/api/oauth/meta" },
      { source: "/.well-known/openid-configuration", destination: "/api/oauth/meta" },
      { source: "/.well-known/oauth-protected-resource", destination: "/api/oauth/resource" },
      { source: "/.well-known/oauth-protected-resource/mcp/:org", destination: "/api/oauth/resource/hub/:org" },
      { source: "/.well-known/oauth-protected-resource/:path*", destination: "/api/oauth/resource" },
    ];
  },
};

export default nextConfig;
