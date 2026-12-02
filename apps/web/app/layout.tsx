import type { Metadata } from "next";
import { Inter, Saira } from "next/font/google";
import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import "./globals.css";

// Polices variables : un seul fichier couvre toutes les graisses (400 à 700).
// next/font les télécharge au build et les sert depuis notre site :
// le navigateur du visiteur n'appelle jamais Google.
const inter = Inter({
  variable: "--font-inter", // branchée sur font-sans dans globals.css
  subsets: ["latin"],
});

const saira = Saira({
  variable: "--font-saira", // branchée sur font-heading dans globals.css
  subsets: ["latin"],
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
      className={`${inter.variable} ${saira.variable} h-full antialiased`}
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
