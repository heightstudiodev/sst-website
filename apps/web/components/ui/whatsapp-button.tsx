import { SITE_CONTACT, whatsappHref } from '@/lib/site';
import { secondaryButtonOnLight, secondaryButtonOnSteel } from './styles';

// Bouton « Écrire sur WhatsApp ». Un vrai lien wa.me seulement si le numéro
// est connu et que l'on n'est pas en démo (whatsappHref) ; sinon le même
// bouton, désactivé, sans aucun lien.
export function WhatsappButton({ onNavy = false }: { onNavy?: boolean }) {
  const href = whatsappHref();
  const className = onNavy ? secondaryButtonOnSteel : secondaryButtonOnLight;

  const content = (
    <>
      <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none"
        stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M21 11.5a8.4 8.4 0 0 1-12.6 7.3L3 20l1.3-5A8.4 8.4 0 1 1 21 11.5z" />
      </svg>
      Écrire sur WhatsApp
    </>
  );

  if (href) {
    // Site externe : nouvel onglet, noopener pour la sécurité
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" className={className}>
        {content}
      </a>
    );
  }

  // Pas de lien : un <span> (pas un <a> sans href, ni un faux bouton cliquable).
  // aria-disabled + texte « (démo) » / « bientôt » : l'état est annoncé et visible.
  return (
    // pointer-events-none : neutralise aussi les effets hover:… des classes de bouton
    <span aria-disabled="true" className={`${className} pointer-events-none opacity-60`}>
      {content}
      <span className="text-sm font-normal">
        {SITE_CONTACT.isDemo ? '(démo)' : '(bientôt)'}
      </span>
    </span>
  );
}
