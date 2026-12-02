// Remplace les caractères spéciaux du HTML par leurs entités.
// À appliquer à TOUTE donnée saisie par un visiteur avant de l'insérer dans
// un email HTML : « <script> » s'affiche alors comme du texte, sans s'exécuter.
const ENTITIES: Record<string, string> = {
  '&': '&amp;', // un seul passage : « &lt; » ajouté n'est pas ré-échappé
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

export function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (char) => ENTITIES[char]);
}
