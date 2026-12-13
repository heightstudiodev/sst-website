import type { Metadata } from "next";
import { Barlow_Condensed, IBM_Plex_Sans } from "next/font/google";
import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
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

export const metadata: Metadata = {
  title: "SST – Steel Service Trading",
  description:
    "Trading de ferraille recyclée, de tôles et de bobines d'acier depuis le Maroc.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="fr"
      className={`${plex.variable} ${barlow.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col font-sans">
        <SiteHeader />
        {/* flex-1 : le contenu pousse le pied de page en bas sur les pages courtes */}
        <div className="flex flex-1 flex-col">{children}</div>
        <SiteFooter />
      </body>
    </html>
  );
}
