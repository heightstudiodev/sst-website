import type { Metadata } from 'next';
import Link from 'next/link';
import { LegalPage, LegalSection } from '@/components/legal/legal-page';
import { LEGAL_INFO, LEGAL_CONTACT, orPlaceholder } from '@/lib/site';

// Page statique : aucune donnée externe, Next la génère une fois au build.
export const metadata: Metadata = {
  alternates: { canonical: '/mentions-legales' }, // adresse officielle de la page (évite les doublons)
  title: 'Mentions légales — SST',
  description:
    "Éditeur, directeur de publication et hébergeur du site de Steel Service Trading (SST).",
  // noindex : pas d'indexation tant que le texte contient des [EMPLACEMENTS].
  // follow : les moteurs peuvent quand même suivre les liens de la page.
  robots: { index: false, follow: true },
};

export default function MentionsLegalesPage() {
  const host = LEGAL_INFO.host;

  return (
    <LegalPage title="Mentions légales" updatedAt="3 décembre 2026">
      <LegalSection title="Éditeur du site">
        <ul>
          <li>Raison sociale : {LEGAL_INFO.companyName}</li>
          <li>Forme juridique : {orPlaceholder(LEGAL_INFO.legalForm, '[FORME JURIDIQUE]')}</li>
          <li>Capital social : {orPlaceholder(LEGAL_INFO.capital, '[CAPITAL SOCIAL]')}</li>
          <li>Siège social : {orPlaceholder(LEGAL_CONTACT.address, '[ADRESSE]')}</li>
          <li>
            Registre du commerce : {orPlaceholder(LEGAL_INFO.rcNumber, '[N° RC ET VILLE DU TRIBUNAL]')}
          </li>
          <li>ICE : {orPlaceholder(LEGAL_INFO.ice, '[ICE]')}</li>
          <li>Téléphone : {orPlaceholder(LEGAL_CONTACT.phone, '[TÉLÉPHONE]')}</li>
          <li>Email : {orPlaceholder(LEGAL_CONTACT.email, '[EMAIL]')}</li>
        </ul>
      </LegalSection>

      <LegalSection title="Directeur de publication">
        <p>
          {orPlaceholder(LEGAL_INFO.publicationDirector, '[DIRECTEUR DE PUBLICATION]')}, en sa
          qualité de [FONCTION].
        </p>
      </LegalSection>

      <LegalSection title="Hébergeur">
        <ul>
          <li>Nom : {orPlaceholder(host.name, '[HÉBERGEUR]')}</li>
          <li>Adresse : {orPlaceholder(host.address, "[ADRESSE DE L'HÉBERGEUR]")}</li>
          <li>Téléphone : {orPlaceholder(host.phone, "[TÉLÉPHONE DE L'HÉBERGEUR]")}</li>
        </ul>
      </LegalSection>

      <LegalSection title="Propriété intellectuelle">
        <p>
          Les textes, le logo, les photographies et la présentation de ce site sont la
          propriété de {LEGAL_INFO.companyName} ou sont utilisés avec l&apos;autorisation de
          leurs auteurs. Toute reproduction, même partielle, sans autorisation écrite préalable
          est interdite.
        </p>
      </LegalSection>

      <LegalSection title="Données personnelles">
        <p>
          Le traitement des données envoyées par le formulaire de demande de devis est décrit
          dans notre <Link href="/confidentialite">politique de confidentialité</Link>.
        </p>
      </LegalSection>

      <LegalSection title="Contact">
        <p>
          Pour toute question sur le site, écrivez-nous à{' '}
          {orPlaceholder(LEGAL_CONTACT.email, '[EMAIL]')}.
        </p>
      </LegalSection>
    </LegalPage>
  );
}
