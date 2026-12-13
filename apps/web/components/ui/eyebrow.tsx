// Petit titre de section : majuscules, espacement 0.1em, 13px.
// Doré foncé sur fond clair (contraste AA), doré clair sur fond marine.
export function Eyebrow({
  children,
  onNavy = false,
  className = '',
}: {
  children: React.ReactNode;
  onNavy?: boolean;
  className?: string;
}) {
  return (
    <p
      className={`text-[13px] font-semibold tracking-[0.1em] uppercase ${
        onNavy ? 'text-signal-light' : 'text-signal-dark'
      } ${className}`}
    >
      {children}
    </p>
  );
}
