// Nom du champ piège du formulaire de devis (voir quote-form.tsx et devis/actions.ts).
// Il est volontairement SANS SENS : un nom comme « website » ou « url » donne envie
// à Chrome et aux gestionnaires de mots de passe de le remplir, et l'API prendrait alors
// un vrai client pour un robot. Seul le navigateur voit ce nom : l'API reçoit toujours
// la propriété `website`.
export const HONEYPOT_FIELD = 'hp_zk3';
