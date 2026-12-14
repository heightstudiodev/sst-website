'use server';
// ATTENTION : une Server Action est une adresse publique. N'importe qui peut lui envoyer
// une requête, même sans passer par la page. Elle doit donc vérifier l'accès elle-même :
// ici, adminFetch envoie le jeton du cookie et l'API (JwtAuthGuard) refuse sinon.

import { revalidatePath } from 'next/cache';
import { adminFetch, API_TIMEOUT_STATUS } from '@/lib/admin-api';
import { API_TIMEOUT_MESSAGE } from '@/lib/api-timeout';
import { isQuoteStatus } from '@/lib/quote-requests';

export type StatusState = { error?: string; success?: boolean };

export async function updateQuoteStatus(
  _prevState: StatusState,
  formData: FormData,
): Promise<StatusState> {
  const id = Number(formData.get('id'));
  const status = formData.get('status');

  // Le formulaire peut être modifié depuis le navigateur : on revalide ici
  if (!Number.isInteger(id) || id < 1 || !isQuoteStatus(status)) {
    return { error: 'Statut invalide.' };
  }

  const res = await adminFetch(`/admin/quote-requests/${id}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status }),
  });

  if (res.status === 404) return { error: "Cette demande n'existe plus." };
  if (res.status === 400) return { error: "Le statut a été refusé par l'API." };
  if (res.status === API_TIMEOUT_STATUS) return { error: API_TIMEOUT_MESSAGE };
  if (!res.ok) {
    console.error(`L'API a répondu ${res.status} sur PATCH /admin/quote-requests/${id}/status`);
    return { error: 'Une erreur est survenue. Réessayez.' };
  }

  // Les pages affichent des données qui viennent de changer : on les recharge
  revalidatePath('/admin/devis');
  revalidatePath(`/admin/devis/${id}`);
  return { success: true };
}
