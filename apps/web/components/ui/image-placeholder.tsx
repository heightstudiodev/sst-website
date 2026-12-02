// Emplacement d'une photo pas encore fournie : affiche le texte [ENTRE CROCHETS].
// heightClass : la hauteur de la zone (ex. 'h-[140px]').
export function ImagePlaceholder({
  label,
  heightClass,
}: {
  label: string;
  heightClass: string;
}) {
  return (
    <div
      className={`${heightClass} flex items-center justify-center bg-placeholder px-4 text-center text-sm text-muted`}
    >
      {label}
    </div>
  );
}
