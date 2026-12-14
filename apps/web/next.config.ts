import type { NextConfig } from "next";

// Adresse de l'API, lue côté serveur seulement (jamais NEXT_PUBLIC_) : elle peut
// être privée en production. Les rewrites sont calculés au build : API_URL doit
// donc exister au moment du `next build`.
const apiUrl = process.env.API_URL;

// En-têtes de sécurité envoyés avec TOUTES les réponses du site (pages, fichiers,
// images). L'API a les siens (helmet, SST-46). Détail : docs/securite.md.
const securityHeaders = [
  // Le navigateur doit croire le Content-Type annoncé, jamais « deviner » un script
  { key: "X-Content-Type-Options", value: "nosniff" },
  // Le site ne peut pas être affiché dans une <iframe> (anti-clickjacking)
  { key: "X-Frame-Options", value: "DENY" },
  // Vers un autre site, on n'envoie que le domaine, jamais le chemin (/admin/devis/12…)
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // Le site n'utilise ni caméra, ni micro, ni géolocalisation : on les coupe
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  // HTTPS obligatoire pendant 1 an. Seulement en production : en local (http),
  // le navigateur l'ignorerait de toute façon.
  ...(process.env.NODE_ENV === "production"
    ? [{ key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" }]
    : []),
];

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  // Photos des produits : le navigateur demande /uploads/<uuid>.webp au SITE, qui
  // relaie à l'API. L'adresse de l'API n'apparaît jamais côté navigateur, et
  // next/image les traite comme des images locales (pas de remotePatterns vers
  // localhost, pas de dangerouslyAllowLocalIP). « :file » = un seul segment.
  async headers() {
    return [{ source: "/(.*)", headers: securityHeaders }];
  },
  async rewrites() {
    if (!apiUrl) return [];
    return [{ source: "/uploads/:file", destination: `${apiUrl}/uploads/:file` }];
  },
  images: {
    // Seules ces images locales peuvent passer par l'optimiseur, sans paramètre
    // de requête. Next ajoute tout seul celles importées en statique (public/images).
    localPatterns: [{ pathname: "/uploads/**", search: "" }],
  },
  experimental: {
    serverActions: {
      // 1 Mo par défaut : trop peu pour une photo. 5 Mo (limite de l'API) + marge
      // pour l'enveloppe multipart. Le proxy (proxy.ts) accepte 10 Mo par défaut.
      bodySizeLimit: '6mb',
    },
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
