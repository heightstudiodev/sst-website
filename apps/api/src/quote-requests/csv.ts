// Génération d'un CSV lisible par Excel en français. Fonction pure : facile à tester.

const SEPARATOR = ';'; // Excel en français attend « ; » (la virgule sert aux décimales)
const LINE_END = '\r\n'; // fin de ligne Windows, celle qu'Excel attend
const BOM = '﻿'; // marque UTF-8 : sans elle, Excel affiche « Ã© » au lieu de « é »

// Un tableur exécute une cellule qui commence par l'un de ces caractères comme une
// FORMULE. Un visiteur peut écrire « =HYPERLINK(...) » dans le formulaire de devis :
// sans protection, Excel l'exécuterait chez l'admin (injection de formules CSV).
const FORMULA_START = /^[=+\-@\t\r]/;

// Exception : un numéro de téléphone (« +33 6 12 34 56 78 »). Seulement des chiffres,
// espaces, points, tirets et parenthèses, un « + » possible au début, et il commence
// par un chiffre ou une parenthèse après ce « + ». Sans lettre, pas de fonction
// appelable. « -2 » n'en fait pas partie : il est préfixé (règle la plus prudente).
const PHONE_LIKE = /^\+?[\d(][\d\s.\-()]*$/;

export function neutralizeFormula(value: string): string {
  return FORMULA_START.test(value) && !PHONE_LIKE.test(value) ? `'${value}` : value;
}

// Tous les champs entre guillemets, guillemets internes doublés : un « ; » ou un saut
// de ligne dans un message reste DANS sa cellule.
function cell(value: string): string {
  return `"${neutralizeFormula(value).replace(/"/g, '""')}"`;
}

// rows : la première ligne est l'en-tête. Chaque valeur est déjà du texte.
export function toCsv(rows: readonly (readonly string[])[]): string {
  return BOM + rows.map((row) => row.map(cell).join(SEPARATOR)).join(LINE_END) + LINE_END;
}
