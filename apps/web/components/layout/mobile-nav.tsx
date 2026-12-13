'use client';
// Composant client : il garde en mémoire si le menu est ouvert (useState)
// et écoute la touche Échap.

import Link from 'next/link';
import { useEffect, useId, useRef, useState } from 'react';
import { NAV_LINKS } from '@/lib/site';
import { primaryButton } from '@/components/ui/styles';

export function MobileNav() {
  const [open, setOpen] = useState(false);
  const menuId = useId(); // relie le bouton à son menu (aria-controls)
  const buttonRef = useRef<HTMLButtonElement>(null);

  // Échap ferme le menu et rend le focus au bouton (navigation au clavier)
  useEffect(() => {
    if (!open) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setOpen(false);
        buttonRef.current?.focus();
      }
    }
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown); // nettoyage
  }, [open]);

  const close = () => setOpen(false);

  return (
    <div className="md:hidden">
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}      // annonce « développé / réduit »
        aria-controls={menuId}
        aria-label={open ? 'Fermer le menu' : 'Ouvrir le menu'}
        onClick={() => setOpen((o) => !o)}
        className="flex h-11 w-11 items-center justify-center rounded-sm text-steel focus-visible:outline-2 focus-visible:outline-steel"
      >
        <svg aria-hidden="true" width="26" height="26" viewBox="0 0 24 24" fill="none"
          stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          {open ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
        </svg>
      </button>

      {/* hidden : un menu fermé est aussi retiré du clavier et des lecteurs d'écran */}
      <nav
        id={menuId}
        aria-label="Navigation principale"
        hidden={!open}
        className="absolute inset-x-0 top-full z-20 border-b border-line bg-white shadow-md"
      >
        <ul className="flex flex-col gap-1 px-6 py-4">
          {NAV_LINKS.map((link) => (
            <li key={link.href}>
              <Link href={link.href} onClick={close}
                className="block rounded-sm py-3 font-medium text-ink hover:text-signal-dark">
                {link.label}
              </Link>
            </li>
          ))}
          <li className="pt-2">
            <Link href="/devis" onClick={close} className={`${primaryButton} w-full`}>
              Demander un devis
            </Link>
          </li>
        </ul>
      </nav>
    </div>
  );
}
