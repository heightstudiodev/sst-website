// Encart affiché en haut des pages légales tant que le texte n'est pas validé.
// role="note" : les lecteurs d'écran l'annoncent comme une remarque.
export function TemplateNotice() {
  return (
    <div role="note" className="mt-8 rounded-sm border-l-4 border-signal bg-plate p-5">
      <p className="font-semibold text-steel">Modèle à faire valider par SST</p>
      <p className="mt-1 text-sm text-muted">
        Ce texte est un modèle. Les informations entre crochets sont à compléter, et
        l&apos;ensemble doit être relu et validé par SST (idéalement avec un conseil
        juridique) avant la mise en ligne.
      </p>
    </div>
  );
}
