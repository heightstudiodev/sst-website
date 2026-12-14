import type { Metadata } from 'next';
import Link from 'next/link';
import { LegalPage, LegalSection } from '@/components/legal/legal-page';
import { LEGAL_INFO, LEGAL_CONTACT, orPlaceholder } from '@/lib/site';

// Page statique : aucune donnée externe, Next la génère une fois au build.
// Durée de conservation et données non conservées :
// docs/decisions/0001-conservation-demandes-devis.md
export const metadata: Metadata = {
  alternates: { canonical: '/confidentialite' }, // adresse officielle de la page (évite les doublons)
  title: 'Politique de confidentialité — SST',
  description:
    'Données collectées par le formulaire de devis de SST, finalité, destinataires, durée de conservation et vos droits.',
  // noindex : pas d'indexation tant que le texte contient des [EMPLACEMENTS].
  // follow : les moteurs peuvent quand même suivre les liens de la page.
  robots: { index: false, follow: true },
};

export default function ConfidentialitePage() {
  const email = orPlaceholder(LEGAL_CONTACT.email, '[EMAIL]');
  const host = orPlaceholder(LEGAL_INFO.host.name, '[HÉBERGEUR]');

  return (
    <LegalPage title="Politique de confidentialité" updatedAt="3 décembre 2026">
      <p className="mt-8">
        Cette page explique quelles données personnelles nous collectons via le formulaire de
        demande de devis, pourquoi, et comment exercer vos droits. Elle s&apos;appuie sur la loi
        marocaine n° 09-08 relative à la protection des personnes physiques à l&apos;égard du
        traitement des données à caractère personnel et, pour les visiteurs situés dans
        l&apos;Union européenne, sur le Règlement général sur la protection des données (RGPD).
      </p>

      <LegalSection title="Responsable du traitement">
        <p>
          {LEGAL_INFO.companyName}, {orPlaceholder(LEGAL_CONTACT.address, '[ADRESSE]')}. Email :{' '}
          {email}. Déclaration auprès de la CNDP :{' '}
          {orPlaceholder(LEGAL_INFO.cndpNumber, '[N° DE DÉCLARATION CNDP]')}.
        </p>
      </LegalSection>

      <LegalSection title="Données collectées">
        <p>Lorsque vous envoyez une demande de devis, nous enregistrons :</p>
        <ul>
          <li>votre nom ;</li>
          <li>le nom de votre société (facultatif) ;</li>
          <li>votre numéro de téléphone ;</li>
          <li>votre adresse email ;</li>
          <li>votre message ;</li>
          <li>le produit concerné, si la demande part d&apos;une fiche produit ;</li>
          <li>votre consentement et sa date (la date d&apos;envoi de la demande).</li>
        </ul>
      </LegalSection>

      <LegalSection title="Finalité et base légale">
        <p>
          Ces données servent uniquement à traiter votre demande de devis : vous répondre, vous
          recontacter et préparer une offre. Elles ne sont ni revendues, ni utilisées pour de la
          prospection.
        </p>
        <p>
          Le traitement repose sur votre consentement, donné en cochant la case du formulaire, et
          sur les échanges préalables à un éventuel contrat que vous avez demandés.
        </p>
      </LegalSection>

      <LegalSection title="Destinataires">
        <ul>
          <li>Les équipes de {LEGAL_INFO.companyName} chargées des devis.</li>
          <li>
            Resend, notre prestataire d&apos;envoi d&apos;emails (sous-traitant), qui transmet la
            notification de votre demande à SST et l&apos;accusé de réception à votre adresse.
            Resend est établi aux États-Unis : vos données sont donc transférées hors du Maroc et
            de l&apos;Union européenne. Garanties encadrant ce transfert :{' '}
            [GARANTIES DU TRANSFERT À CONFIRMER].
          </li>
          <li>
            {host}, hébergeur du site et de la base de données (sous-traitant).
          </li>
        </ul>
        <p>Vos données ne sont communiquées à aucun autre tiers.</p>
      </LegalSection>

      <LegalSection title="Durée de conservation">
        <p>
          Une demande de devis est conservée <strong>3 ans à compter de son envoi</strong>, puis
          supprimée. Les emails reçus par SST au sujet de votre demande suivent la même durée.
        </p>
        <p>
          Si votre demande aboutit à une relation commerciale, les données concernées sont alors
          conservées selon les règles applicables à la gestion des clients et aux obligations
          comptables.
        </p>
      </LegalSection>

      <LegalSection title="Données que nous ne conservons pas">
        <ul>
          <li>
            Votre adresse IP sert seulement à limiter le nombre de demandes (protection contre
            les envois abusifs). Elle reste au plus 10 minutes en mémoire et n&apos;est jamais
            enregistrée.
          </li>
          <li>
            Le site n&apos;utilise aucun cookie publicitaire ni de mesure d&apos;audience. Les
            polices de caractères sont hébergées par le site lui-même : votre navigateur ne
            contacte pas Google.
          </li>
        </ul>
      </LegalSection>

      <LegalSection title="Vos droits">
        <p>Selon la loi 09-08, vous disposez d&apos;un droit :</p>
        <ul>
          <li>d&apos;accès à vos données ;</li>
          <li>de rectification ;</li>
          <li>d&apos;opposition, pour un motif légitime.</li>
        </ul>
        <p>Si vous êtes dans l&apos;Union européenne, le RGPD vous donne aussi un droit :</p>
        <ul>
          <li>d&apos;effacement ;</li>
          <li>de limitation du traitement ;</li>
          <li>à la portabilité de vos données ;</li>
          <li>de retirer votre consentement à tout moment, sans remettre en cause le traitement déjà effectué.</li>
        </ul>
        <p>
          Pour exercer ces droits, écrivez-nous à {email}. Nous vous répondons dans un délai
          d&apos;un mois. Ce délai peut être prolongé de deux mois pour une demande complexe ;
          nous vous en informons alors dans le premier mois.
        </p>
      </LegalSection>

      <LegalSection title="Réclamation">
        <p>
          Si vous estimez que vos droits ne sont pas respectés, vous pouvez saisir la Commission
          nationale de contrôle de la protection des données à caractère personnel (CNDP),{' '}
          <a href="https://www.cndp.ma" target="_blank" rel="noopener noreferrer">www.cndp.ma</a>.
          Dans l&apos;Union européenne, vous pouvez saisir l&apos;autorité de protection des
          données de votre pays, par exemple la CNIL en France,{' '}
          <a href="https://www.cnil.fr" target="_blank" rel="noopener noreferrer">www.cnil.fr</a>.
        </p>
      </LegalSection>

      <LegalSection title="Modification de cette politique">
        <p>
          Nous pouvons mettre à jour cette politique ; la date de dernière mise à jour figure en
          haut de la page. Voir aussi les <Link href="/mentions-legales">mentions légales</Link>.
        </p>
      </LegalSection>
    </LegalPage>
  );
}
