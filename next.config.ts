import type { NextConfig } from "next";

// Les fichiers de l'appli (/hub-app/app.<empreinte>.js|css) changent de nom à chaque version :
// le navigateur peut les garder en cache pour toujours.
const nextConfig: NextConfig = {
  async headers() {
    return [{ source: "/hub-app/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }] }];
  },
};

export default nextConfig;
