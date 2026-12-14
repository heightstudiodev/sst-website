import type { Metadata } from 'next';

// Adresse publique du site (https://…, sans / final), pour les liens absolus :
// canonical, Open Graph, sitemap, robots et données structurées.
// Lue dans SITE_URL (apps/web/.env.local en local, variables de l'hébergeur en
// production), jamais écrite en dur. Repli sur localhost pour le développement.
export const SITE_URL = (process.env.SITE_URL ?? 'http://localhost:3000').replace(/\/+$/, '');

// Aperçu de partage (WhatsApp, LinkedIn…) commun à tout le site. Une page qui définit
// son propre openGraph REMPLACE celui du layout (pas de fusion) : elle repart de celui-ci.
export const DEFAULT_OPEN_GRAPH = {
  type: 'website',
  locale: 'fr_FR',
  siteName: 'Steel Service Trading',
  images: [
    {
      url: '/images/hero-port.jpg',
      alt: "Grappin chargeant de la ferraille près d'un cargo à quai, au coucher du soleil",
    },
  ],
} satisfies Metadata['openGraph'];
