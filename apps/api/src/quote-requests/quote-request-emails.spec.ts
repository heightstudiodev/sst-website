import { describe, expect, it } from 'vitest';
import { buildClientEmail, buildSstEmail, type QuoteEmailData } from './quote-request-emails.js';

const data: QuoteEmailData = {
  id: 42,
  createdAt: new Date('2026-12-02T10:00:00Z'),
  name: 'Jean Dupont',
  phone: '06 12 34 56 78',
  email: 'jean@example.com',
  message: 'Ligne 1\nLigne 2',
};

// Un visiteur malveillant met du HTML dans chaque champ texte
const malicious: QuoteEmailData = {
  ...data,
  name: '<b>Jean</b>',
  company: '<a href="https://pirate.example">ACME</a>',
  message: '<img src=x onerror=alert(1)>',
  productName: '<i>Fer</i>',
};

describe('buildSstEmail', () => {
  it('contient tout le détail de la demande', () => {
    const { subject, html, text } = buildSstEmail({ ...data, company: 'ACME', productName: 'Fer plat' });

    expect(subject).toBe('Demande de devis n°42 — Jean Dupont');
    for (const value of ['n°42', 'Jean Dupont', 'ACME', '06 12 34 56 78', 'jean@example.com', 'Fer plat']) {
      expect(html).toContain(value);
      expect(text).toContain(value);
    }
  });

  it('indique une demande générale sans produit, et « — » sans société', () => {
    const { html } = buildSstEmail(data);
    expect(html).toContain('Demande générale');
    expect(html).toContain('<td>—</td>');
  });

  it('convertit les retours à la ligne du message en <br>', () => {
    expect(buildSstEmail(data).html).toContain('Ligne 1<br>Ligne 2');
  });

  it('échappe toutes les données du visiteur dans le HTML', () => {
    const { html } = buildSstEmail(malicious);

    expect(html).toContain('&lt;b&gt;Jean&lt;/b&gt;');
    expect(html).toContain('&lt;a href=&quot;https://pirate.example&quot;&gt;ACME&lt;/a&gt;');
    expect(html).toContain('&lt;img src=x onerror=alert(1)&gt;');
    expect(html).toContain('&lt;i&gt;Fer&lt;/i&gt;');
    // Aucune balise du visiteur ne survit telle quelle
    expect(html).not.toMatch(/<(b|a|img|i)[\s>]/);
  });

  it('garde le sujet sur une seule ligne', () => {
    expect(buildSstEmail({ ...data, name: 'Jean\nBcc: x@y.z' }).subject).toBe(
      'Demande de devis n°42 — Jean Bcc: x@y.z',
    );
  });
});

describe('buildClientEmail', () => {
  it('remercie le client avec le numéro et le produit', () => {
    const { subject, html, text } = buildClientEmail({ ...data, productName: 'Fer plat' });

    expect(subject).toBe('Votre demande de devis n°42 — SST');
    expect(html).toContain('Bonjour Jean Dupont');
    expect(html).toContain('n°42');
    expect(html).toContain('Fer plat');
    expect(text).toContain('Fer plat');
  });

  it('ne recopie pas le message du client (anti-spam)', () => {
    const { html, text } = buildClientEmail(data);
    expect(html).not.toContain('Ligne 1');
    expect(text).not.toContain('Ligne 1');
  });

  it('échappe le nom et le produit dans le HTML', () => {
    const { html } = buildClientEmail(malicious);
    expect(html).toContain('Bonjour &lt;b&gt;Jean&lt;/b&gt;');
    expect(html).toContain('&lt;i&gt;Fer&lt;/i&gt;');
    expect(html).not.toMatch(/<(b|i)>/);
  });
});
