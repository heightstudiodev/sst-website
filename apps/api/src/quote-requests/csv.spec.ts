import { describe, expect, it } from 'vitest';
import { neutralizeFormula, toCsv } from './csv.js';

const BOM = '﻿';

describe('toCsv', () => {
  it('commence par le BOM UTF-8 et finit chaque ligne par \\r\\n', () => {
    const csv = toCsv([['a', 'b'], ['c', 'd']]);
    expect(csv.startsWith(BOM)).toBe(true);
    expect(csv).toBe(`${BOM}"a";"b"\r\n"c";"d"\r\n`);
  });

  it('met tous les champs entre guillemets et double les guillemets internes', () => {
    expect(toCsv([['Il a dit "bonjour"']])).toBe(`${BOM}"Il a dit ""bonjour"""\r\n`);
  });

  it('garde un « ; » dans sa cellule', () => {
    expect(toCsv([['tôle; poutrelle', 'x']])).toBe(`${BOM}"tôle; poutrelle";"x"\r\n`);
  });

  it('garde les sauts de ligne du message dans le champ', () => {
    expect(toCsv([['ligne 1\nligne 2']])).toBe(`${BOM}"ligne 1\nligne 2"\r\n`);
  });

  it('conserve les accents', () => {
    expect(toCsv([['Société Générale — Tôles à façon']])).toContain('Société Générale — Tôles à façon');
  });

  it('neutralise une formule dans une cellule', () => {
    expect(toCsv([['=HYPERLINK("http://x","clic")']])).toBe(
      `${BOM}"'=HYPERLINK(""http://x"",""clic"")"\r\n`,
    );
  });
});

describe('neutralizeFormula (injection de formules CSV)', () => {
  it.each([
    ['=cmd|/C calc!A0', "'=cmd|/C calc!A0"],
    ['=1+1', "'=1+1"],
    ['+1+1', "'+1+1"],
    ['@SUM(A1:A2)', "'@SUM(A1:A2)"],
    ['-2', "'-2"],
    ['-2+3', "'-2+3"],
    ['\t=1', "'\t=1"],
    ['\r=1', "'\r=1"],
  ])('préfixe « %s » par une apostrophe', (value, expected) => {
    expect(neutralizeFormula(value)).toBe(expected);
  });

  it.each(['+33 6 12 34 56 78', '+33612345678', '+33 (0)6 12.34.56-78', '06 12 34 56 78'])(
    'garde le téléphone « %s » tel quel',
    (phone) => {
      expect(neutralizeFormula(phone)).toBe(phone);
    },
  );

  it.each(['Bonjour', 'Jean Dupont', 'tôle 2-3 mm', ''])('ne touche pas « %s »', (value) => {
    expect(neutralizeFormula(value)).toBe(value);
  });

  it('préfixe un faux téléphone qui contient des lettres', () => {
    expect(neutralizeFormula('+33 HYPERLINK')).toBe("'+33 HYPERLINK");
  });
});
