// Le libellé est écrit en toutes lettres : la couleur seule ne porte pas l'information
export function VisibilityBadge({ visible }: { visible: boolean }) {
  return (
    <span
      className={`inline-block rounded-full px-3 py-1 text-sm font-semibold ${
        visible ? 'bg-success-bg text-success' : 'bg-placeholder text-steel'
      }`}
    >
      {visible ? 'Visible' : 'Caché'}
    </span>
  );
}
