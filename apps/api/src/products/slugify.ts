// Transforme un nom en slug d'URL : « Tôle laminée à chaud » → « tole-laminee-a-chaud ».
// Fonction pure, sans dépendance : facile à tester et identique partout.
export function slugify(name: string): string {
  return name
    .normalize('NFD') // « é » devient « e » + accent séparé…
    .replace(/[̀-ͯ]/g, '') // …et on retire l'accent
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-') // tout ce qui n'est ni lettre ni chiffre devient un tiret
    .replace(/^-+|-+$/g, ''); // pas de tiret au début ni à la fin
}
