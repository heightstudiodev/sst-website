'use server';
// ATTENTION : une Server Action est une adresse publique. N'importe qui peut lui envoyer
// une requête, même sans passer par la page. Chaque action vérifie donc l'accès
// (adminFetch envoie le jeton du cookie, l'API refuse sinon) et revalide ses entrées.

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { adminFetch, API_TIMEOUT_STATUS } from '@/lib/admin-api';
import { API_TIMEOUT_MESSAGE } from '@/lib/api-timeout';
import {
  DESCRIPTION_MAX,
  IMAGE_TYPES,
  MAX_IMAGE_BYTES,
  NAME_MAX,
  NAME_MIN,
  SLUG_MAX,
  SLUG_MIN,
  SLUG_PATTERN,
} from '@/lib/admin-products';

// Valeurs saisies, renvoyées au formulaire pour ne pas les faire retaper après une erreur
export type ProductFormValues = {
  name: string;
  slug: string;
  description: string;
  categoryId: string;
  isVisible: boolean;
};

export type ProductFormState = { error?: string; success?: string; values?: ProductFormValues };
export type ImageFormState = { error?: string; success?: string };

function text(formData: FormData, name: string): string {
  const value = formData.get(name);
  return typeof value === 'string' ? value.trim() : '';
}

function readId(formData: FormData): number | null {
  const id = Number(formData.get('id'));
  return Number.isInteger(id) && id >= 1 ? id : null;
}

// Lit et vérifie les champs. Renvoie un message d'erreur, ou le corps à envoyer à l'API.
function parseProductForm(formData: FormData):
  | { values: ProductFormValues; error: string }
  | { values: ProductFormValues; body: Record<string, unknown> } {
  const values: ProductFormValues = {
    name: text(formData, 'name'),
    slug: text(formData, 'slug'),
    description: text(formData, 'description'),
    categoryId: text(formData, 'categoryId'),
    isVisible: formData.get('isVisible') === 'on', // case à cocher : absente = décochée
  };

  if (values.name.length < NAME_MIN || values.name.length > NAME_MAX) {
    return { values, error: `Le nom doit faire entre ${NAME_MIN} et ${NAME_MAX} caractères.` };
  }
  if (
    values.slug !== '' &&
    (values.slug.length < SLUG_MIN || values.slug.length > SLUG_MAX || !SLUG_PATTERN.test(values.slug))
  ) {
    return {
      values,
      error: 'Slug invalide : minuscules sans accent, chiffres et tirets simples (ex. tole-laminee).',
    };
  }
  if (values.description.length > DESCRIPTION_MAX) {
    return { values, error: `La description ne doit pas dépasser ${DESCRIPTION_MAX} caractères.` };
  }
  const categoryId = Number(values.categoryId);
  if (!Number.isInteger(categoryId) || categoryId < 1) {
    return { values, error: 'Choisissez une catégorie.' };
  }

  // Liste blanche : on construit le corps champ par champ (jamais le FormData tel quel)
  return {
    values,
    body: {
      name: values.name,
      // Slug vide : absent du corps → l'API le génère (création) ou le garde (modification)
      ...(values.slug ? { slug: values.slug } : {}),
      description: values.description, // vide = effacée (l'API la met à null)
      categoryId,
      isVisible: values.isVisible,
    },
  };
}

// Message lisible à partir d'une réponse d'erreur de l'API
async function apiErrorMessage(res: Response): Promise<string> {
  if (res.status === 409) return 'Ce slug est déjà utilisé par un autre produit.';
  if (res.status === 404) return "Ce produit n'existe plus.";
  if (res.status === 413) return 'Image trop lourde (5 Mo maximum).';
  if (res.status === API_TIMEOUT_STATUS) return API_TIMEOUT_MESSAGE;
  if (res.status === 400) {
    // Nos messages métier (catégorie inconnue, format d'image…) sont une chaîne en français ;
    // ceux de class-validator, un tableau en anglais : on les remplace par un message générique.
    const data: unknown = await res.json().catch(() => null);
    const message = (data as { message?: unknown } | null)?.message;
    return typeof message === 'string' ? message : "Données refusées par l'API : vérifiez les champs.";
  }
  console.error(`L'API a répondu ${res.status}`);
  return 'Une erreur est survenue. Réessayez.';
}

// Les pages qui affichent des produits : on les recharge après chaque modification
function revalidateCatalogue(id?: number) {
  revalidatePath('/admin/catalogue');
  if (id) revalidatePath(`/admin/catalogue/${id}`);
  revalidatePath('/catalogue', 'layout'); // catalogue public et pages des catégories
  revalidatePath('/produits/[slug]', 'page');
  revalidatePath('/'); // aperçu du catalogue sur l'accueil
}

export async function createProduct(
  _prevState: ProductFormState,
  formData: FormData,
): Promise<ProductFormState> {
  const parsed = parseProductForm(formData);
  if ('error' in parsed) return { error: parsed.error, values: parsed.values };

  const res = await adminFetch('/admin/products', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(parsed.body),
  });
  if (!res.ok) return { error: await apiErrorMessage(res), values: parsed.values };

  const created = (await res.json().catch(() => null)) as { id?: unknown } | null;
  const id = created?.id;
  if (typeof id !== 'number') {
    console.error('Réponse POST /admin/products sans id');
    return { error: 'Une erreur est survenue. Réessayez.', values: parsed.values };
  }

  revalidateCatalogue(id);
  // redirect() fonctionne en levant une erreur spéciale : il doit rester hors d'un try/catch
  redirect(`/admin/catalogue/${id}?cree=1`);
}

export async function updateProduct(
  _prevState: ProductFormState,
  formData: FormData,
): Promise<ProductFormState> {
  const id = readId(formData);
  const parsed = parseProductForm(formData);
  if (!id) return { error: 'Produit invalide.', values: parsed.values };
  if ('error' in parsed) return { error: parsed.error, values: parsed.values };

  const res = await adminFetch(`/admin/products/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(parsed.body),
  });
  if (!res.ok) return { error: await apiErrorMessage(res), values: parsed.values };

  revalidateCatalogue(id);
  return { success: 'Produit enregistré.' };
}

export async function uploadProductImage(
  _prevState: ImageFormState,
  formData: FormData,
): Promise<ImageFormState> {
  const id = readId(formData);
  const file = formData.get('image');
  if (!id) return { error: 'Produit invalide.' };
  if (!(file instanceof File) || file.size === 0) return { error: 'Choisissez une image.' };
  if (file.size > MAX_IMAGE_BYTES) return { error: 'Image trop lourde (5 Mo maximum).' };
  // Simple confort : le type annoncé par le navigateur se falsifie.
  // La vraie vérification (par le contenu du fichier) est faite par l'API.
  if (!IMAGE_TYPES.includes(file.type)) return { error: 'Format accepté : JPEG, PNG ou WebP.' };

  const body = new FormData();
  body.append('image', file, file.name);
  // Pas de Content-Type fixé à la main : fetch ajoute « multipart/form-data; boundary=… »
  const res = await adminFetch(`/admin/products/${id}/image`, { method: 'PUT', body });
  if (!res.ok) return { error: await apiErrorMessage(res) };

  revalidateCatalogue(id);
  return { success: 'Image enregistrée.' };
}

export async function removeProductImage(
  _prevState: ImageFormState,
  formData: FormData,
): Promise<ImageFormState> {
  const id = readId(formData);
  if (!id) return { error: 'Produit invalide.' };

  const res = await adminFetch(`/admin/products/${id}/image`, { method: 'DELETE' });
  if (!res.ok) return { error: await apiErrorMessage(res) };

  revalidateCatalogue(id);
  return { success: 'Image retirée.' };
}
