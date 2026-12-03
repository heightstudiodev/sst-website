import { Eyebrow } from '@/components/ui/eyebrow';
import { TemplateNotice } from './template-notice';

// Gabarit commun des pages légales : colonne étroite (plus lisible pour un
// texte long), titre, date de mise à jour et encart « modèle à valider ».
// Les variantes [&_p]… stylent les paragraphes, listes et liens du contenu,
// sans ajouter le plugin @tailwindcss/typography pour deux pages.
export function LegalPage({
  title,
  updatedAt,
  children,
}: {
  title: string;
  updatedAt: string;
  children: React.ReactNode;
}) {
  return (
    <main className="mx-auto w-full max-w-[760px] px-6 pt-14 pb-20">
      <Eyebrow className="mb-2">Informations légales</Eyebrow>
      <h1 className="font-heading text-[clamp(32px,4vw,44px)] leading-[1.1] font-bold text-navy">
        {title}
      </h1>
      <p className="mt-3 text-sm text-muted">Dernière mise à jour : {updatedAt}</p>

      <TemplateNotice />

      <div className="text-ink [&_a]:font-medium [&_a]:text-gold-dark [&_a]:underline [&_a:hover]:no-underline [&_li]:mt-1.5 [&_p]:mt-3 [&_ul]:mt-3 [&_ul]:list-disc [&_ul]:pl-6">
        {children}
      </div>
    </main>
  );
}

// Une section : un H2 et son contenu
export function LegalSection({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="mt-10 border-t border-line pt-8">
      <h2 className="font-heading text-2xl font-bold text-navy">{title}</h2>
      {children}
    </section>
  );
}
