import { describe, expect, it } from 'vitest';
import { escapeHtml } from './escape-html.js';

describe('escapeHtml', () => {
  it('échappe les 5 caractères spéciaux du HTML', () => {
    expect(escapeHtml(`& < > " '`)).toBe('&amp; &lt; &gt; &quot; &#39;');
  });

  it('neutralise une balise <script>', () => {
    expect(escapeHtml('<script>alert(1)</script>')).toBe(
      '&lt;script&gt;alert(1)&lt;/script&gt;',
    );
  });

  it('neutralise un attribut injecté', () => {
    expect(escapeHtml('" onmouseover="alert(1)')).toBe(
      '&quot; onmouseover=&quot;alert(1)',
    );
  });

  it("n'échappe qu'une fois (pas de &amp;lt;)", () => {
    expect(escapeHtml('<')).toBe('&lt;');
  });

  it('laisse le texte normal intact, accents compris', () => {
    expect(escapeHtml('Poutrelle IPE 200 — 12 m, déjà coupée')).toBe(
      'Poutrelle IPE 200 — 12 m, déjà coupée',
    );
  });
});
