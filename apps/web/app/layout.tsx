import type { Metadata } from "next";
import { Barlow_Condensed, IBM_Plex_Sans } from "next/font/google";
import { DemoBanner } from "@/components/demo-banner";
import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import { SITE_CONTACT } from "@/lib/site";
import { DEFAULT_OPEN_GRAPH, IS_DEMO, SITE_URL } from "@/lib/seo";
import "./globals.css";

// Deux polices, chargées avec les seules graisses utilisées.
// next/font les télécharge au build et les sert depuis notre site :
// le navigateur du visiteur n'appelle jamais Google.
const plex = IBM_Plex_Sans({
  variable: "--font-plex", // branchée sur font-sans dans globals.css
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

// Condensée : les titres restent larges et puissants sans prendre toute la ligne
const barlow = Barlow_Condensed({
  variable: "--font-barlow", // branchée sur font-heading dans globals.css
  subsets: ["latin"],
  weight: ["500", "600", "700"],
});

const DESCRIPTION =
  "Trading de ferraille recyclée, de tôles et de bobines d'acier depuis le Maroc.";

export const metadata: Metadata = {
  // Base des URL relatives ci-dessous (canonical, image de partage)
  metadataBase: new URL(SITE_URL),
  title: "SST – Steel Service Trading",
  description: DESCRIPTION,
  // Pas de canonical ici : il serait hérité par toutes les pages. Chaque page déclare le sien.
  // Aperçu quand un lien du site est partagé (WhatsApp, LinkedIn…)
  openGraph: {
    ...DEFAULT_OPEN_GRAPH,
    title: "SST – Steel Service Trading",
    description: DESCRIPTION,
  },
  // Démo : aucune page dans Google. Hors démo, la clé n'existe pas du tout.
  ...(IS_DEMO ? { robots: { index: false, follow: false } } : {}),
};

// Données structurées « Organization » (lues par Google). Seulement des
// informations RÉELLES : tant que les coordonnées sont fictives (isDemo), on n'en
// publie aucune.
const organization = {
  "@context": "https://schema.org",
  "@type": "Organization",
  name: "Steel Service Trading",
  alternateName: "SST",
  url: SITE_URL,
  logo: `${SITE_URL}/images/logo-sst.png`,
  ...(SITE_CONTACT.isDemo
    ? {}
    : {
        ...(SITE_CONTACT.email ? { email: SITE_CONTACT.email } : {}),
        ...(SITE_CONTACT.phoneE164 ? { telephone: SITE_CONTACT.phoneE164 } : {}),
        ...(SITE_CONTACT.address ? { address: SITE_CONTACT.address } : {}),
      }),
};
// « < » échappé : aucun texte ne peut fermer la balise <script> (XSS)
const organizationJsonLd = JSON.stringify(organization).replace(/</g, "\\u003c");

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="fr"
      className={`${plex.variable} ${barlow.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col font-sans">
        {/* Lien d'évitement : premier élément atteint au clavier (Tab), il saute
            l'en-tête et le menu. Invisible tant qu'il n'a pas le focus. */}
        <a
          href="#contenu"
          className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:rounded-sm focus:bg-signal focus:px-4 focus:py-2 focus:font-semibold focus:text-steel-900"
        >
          Aller au contenu
        </a>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: organizationJsonLd }}
        />
        {IS_DEMO && <DemoBanner />}
        <SiteHeader />
        {/* flex-1 : le contenu pousse le pied de page en bas sur les pages courtes.
            tabIndex -1 : la cible du lien d'évitement peut recevoir le focus. */}
        <div id="contenu" tabIndex={-1} className="flex flex-1 flex-col focus:outline-none">
          {children}
        </div>
        <SiteFooter />
      </body>
    </html>
  );
}
