import { escapeHtml } from '../mail/escape-html.js';

// Les données nécessaires pour écrire les deux emails d'une demande de devis.
export type QuoteEmailData = {
  id: number;
  createdAt: Date;
  name: string;
  company?: string;
  phone: string;
  email: string;
  message: string;
  productName?: string; // absent = demande générale
};

type EmailContent = { subject: string; html: string; text: string };

// Échappe puis garde les retours à la ligne. L'ordre compte : on échappe
// D'ABORD, sinon le « <br> » ajouté serait lui-même transformé en texte.
function multiline(value: string): string {
  return escapeHtml(value).replace(/\r?\n/g, '<br>');
}

function formatDate(date: Date): string {
  return date.toLocaleString('fr-FR', { timeZone: 'Europe/Paris' });
}

// Email envoyé à SST : tout le détail de la demande.
export function buildSstEmail(data: QuoteEmailData): EmailContent {
  const product = data.productName ?? 'Demande générale';
  const rows: [string, string][] = [
    ['Date', formatDate(data.createdAt)],
    ['Nom', data.name],
    ['Société', data.company ?? '—'],
    ['Téléphone', data.phone],
    ['Email', data.email],
    ['Produit', product],
  ];

  const html = `
    <h1>Nouvelle demande de devis n°${data.id}</h1>
    <table cellpadding="4">
      ${rows
        .map(([label, value]) => `<tr><th align="left">${label}</th><td>${escapeHtml(value)}</td></tr>`)
        .join('\n      ')}
    </table>
    <h2>Message</h2>
    <p>${multiline(data.message)}</p>
  `;

  const text = [
    `Nouvelle demande de devis n°${data.id}`,
    ...rows.map(([label, value]) => `${label} : ${value}`),
    '',
    'Message :',
    data.message,
  ].join('\n');

  return {
    // Retours à la ligne du nom remplacés par des espaces : un sujet tient sur une ligne
    subject: `Demande de devis n°${data.id} — ${data.name.replace(/\s+/g, ' ')}`,
    html,
    text,
  };
}

// Accusé de réception envoyé au client.
// Volontairement SANS recopier son message : n'importe qui peut saisir
// n'importe quelle adresse dans le formulaire. Recopier le message permettrait
// d'envoyer un texte choisi par un spammeur à des inconnus, depuis le domaine de SST.
export function buildClientEmail(data: QuoteEmailData): EmailContent {
  const about = data.productName
    ? ` concernant « ${data.productName} »`
    : '';

  const html = `
    <p>Bonjour ${escapeHtml(data.name)},</p>
    <p>Nous avons bien reçu votre demande de devis n°${data.id}${escapeHtml(about)}.</p>
    <p>Notre équipe vous recontacte rapidement.</p>
    <p>Steel Service Trading</p>
  `;

  const text = [
    `Bonjour ${data.name},`,
    '',
    `Nous avons bien reçu votre demande de devis n°${data.id}${about}.`,
    'Notre équipe vous recontacte rapidement.',
    '',
    'Steel Service Trading',
  ].join('\n');

  return {
    subject: `Votre demande de devis n°${data.id} — SST`,
    html,
    text,
  };
}
