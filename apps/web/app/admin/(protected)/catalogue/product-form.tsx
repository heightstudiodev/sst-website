'use client';
// Composant client : useActionState affiche le résultat et l'état « en cours »,
// et l'aperçu du slug / de l'image se met à jour pendant la saisie.

import { useActionState, useEffect, useState } from 'react';
import { primaryButtonSm, secondaryButtonOnLight } from '@/components/ui/styles';
import {
  DESCRIPTION_MAX,
  NAME_MAX,
  SLUG_MAX,
  slugify,
  type AdminProduct,
} from '@/lib/admin-products';
import {
  createProduct,
  removeProductImage,
  updateProduct,
  uploadProductImage,
  type ImageFormState,
  type ProductFormState,
} from './actions';

type CategoryOption = { id: number; name: string };

const inputClass =
  'mt-1 w-full rounded-sm border border-line bg-white px-3 py-2 focus:border-steel focus:outline-none';

const initialState: ProductFormState = {};

// Formulaire partagé : création (sans product) et modification (avec product).
// imageSrc : adresse complète de l'image actuelle, calculée côté serveur.
export function ProductForm({
  categories,
  product,
  imageSrc,
}: {
  categories: CategoryOption[];
  product?: AdminProduct;
  imageSrc?: string | null;
}) {
  const [state, action, pending] = useActionState(
    product ? updateProduct : createProduct,
    initialState,
  );

  // Valeurs affichées : celles renvoyées après une erreur, sinon celles du produit
  const v = state.values ?? {
    name: product?.name ?? '',
    slug: product?.slug ?? '',
    description: product?.description ?? '',
    categoryId: product ? String(product.categoryId) : '',
    isVisible: product?.isVisible ?? false,
  };

  // Suivis seulement pour l'aperçu du slug (les champs restent non contrôlés)
  const [name, setName] = useState(v.name);
  const [slug, setSlug] = useState(v.slug);
  const previewSlug = slug.trim() || (product ? product.slug : slugify(name));

  return (
    <div className="flex flex-col gap-6">
      <form action={action} className="flex flex-col gap-4">
        {product && <input type="hidden" name="id" value={product.id} />}

        <label className="block">
          <span className="font-medium">Nom *</span>
          <input
            name="name"
            required
            minLength={2}
            maxLength={NAME_MAX}
            defaultValue={v.name}
            onChange={(e) => setName(e.target.value)}
            className={inputClass}
          />
        </label>

        <label className="block">
          <span className="font-medium">Slug (adresse de la page)</span>
          <input
            name="slug"
            maxLength={SLUG_MAX}
            pattern="[a-z0-9]+(-[a-z0-9]+)*"
            defaultValue={v.slug}
            onChange={(e) => setSlug(e.target.value)}
            aria-describedby="slug-help"
            className={inputClass}
          />
          <span id="slug-help" className="mt-1 block text-sm text-muted">
            {product
              ? 'Laissé vide, le slug actuel est conservé. Le changer casse les liens déjà partagés.'
              : 'Laissé vide, il est généré depuis le nom.'}{' '}
            Adresse : <code className="text-ink">/produits/{previewSlug || '…'}</code>
          </span>
        </label>

        <label className="block">
          <span className="font-medium">Description</span>
          <textarea
            name="description"
            rows={5}
            maxLength={DESCRIPTION_MAX}
            defaultValue={v.description}
            className={inputClass}
          />
        </label>

        <label className="block">
          <span className="font-medium">Catégorie *</span>
          <select name="categoryId" required defaultValue={v.categoryId} className={inputClass}>
            <option value="" disabled>
              Choisir une catégorie
            </option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </label>

        <label className="flex items-start gap-2">
          <input name="isVisible" type="checkbox" defaultChecked={v.isVisible} className="mt-1" />
          <span>
            <span className="font-medium">Visible sur le site</span>
            <span className="block text-sm text-muted">
              Décoché, le produit est caché : il disparaît du catalogue public.
            </span>
          </span>
        </label>

        {/* aria-live : les lecteurs d'écran annoncent le message quand il change */}
        <div aria-live="polite">
          {state.error && (
            <p role="alert" className="rounded-sm bg-danger-bg p-3 text-danger">
              {state.error}
            </p>
          )}
          {state.success && (
            <p role="status" className="rounded-sm bg-success-bg p-3 text-success">
              {state.success}
            </p>
          )}
        </div>

        <button
          type="submit"
          disabled={pending} // empêche le double envoi
          className={`${primaryButtonSm} self-start disabled:opacity-60`}
        >
          {pending ? 'Enregistrement…' : product ? 'Enregistrer' : 'Créer le produit'}
        </button>
        <p className="text-xs text-muted">* Champs obligatoires</p>
      </form>

      {product ? (
        <ImageSection productId={product.id} imageSrc={imageSrc ?? null} />
      ) : (
        <p className="text-sm text-muted">La photo pourra être ajoutée une fois le produit créé.</p>
      )}
    </div>
  );
}

const initialImageState: ImageFormState = {};

function ImageSection({ productId, imageSrc }: { productId: number; imageSrc: string | null }) {
  const [preview, setPreview] = useState<string | null>(null);
  // Après un envoi ou un retrait réussi, l'image du serveur remplace l'aperçu local
  const [uploadState, uploadAction, uploading] = useActionState(
    async (prev: ImageFormState, formData: FormData) => {
      const result = await uploadProductImage(prev, formData);
      if (result.success) setPreview(null);
      return result;
    },
    initialImageState,
  );
  const [removeState, removeAction, removing] = useActionState(
    async (prev: ImageFormState, formData: FormData) => {
      const result = await removeProductImage(prev, formData);
      if (result.success) setPreview(null);
      return result;
    },
    initialImageState,
  );

  // L'aperçu local est une URL temporaire : on la libère quand elle ne sert plus
  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview);
    };
  }, [preview]);

  const shown = preview ?? imageSrc;

  return (
    <section aria-labelledby="image-title" className="border-t border-line pt-6">
      <h2 id="image-title" className="font-semibold">
        Photo du produit
      </h2>

      <div className="mt-3 flex aspect-[4/3] w-full max-w-sm items-center justify-center overflow-hidden rounded-sm border border-line bg-placeholder">
        {shown ? (
          // <img> simple : l'aperçu local est une URL blob:, que next/image ne sait pas
          // optimiser. Le site public, lui, passe par next/image (ProductImage).
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={shown}
            alt={preview ? 'Aperçu de la nouvelle photo' : 'Photo actuelle du produit'}
            className="h-full w-full object-cover"
          />
        ) : (
          <span className="text-sm text-muted">Pas de photo</span>
        )}
      </div>

      <form action={uploadAction} className="mt-4 flex flex-wrap items-end gap-3">
        <input type="hidden" name="id" value={productId} />
        <label className="block">
          <span className="font-medium">Nouvelle photo</span>
          <input
            name="image"
            type="file"
            required
            accept="image/jpeg,image/png,image/webp"
            aria-describedby="image-help"
            onChange={(e) => {
              const file = e.target.files?.[0];
              setPreview(file ? URL.createObjectURL(file) : null);
            }}
            className="mt-1 block text-sm"
          />
          <span id="image-help" className="mt-1 block text-sm text-muted">
            JPEG, PNG ou WebP, 5 Mo maximum.
          </span>
        </label>
        <button
          type="submit"
          disabled={uploading || removing}
          className={`${primaryButtonSm} disabled:opacity-60`}
        >
          {uploading ? 'Envoi…' : 'Envoyer la photo'}
        </button>
      </form>

      {imageSrc && (
        <form action={removeAction} className="mt-3">
          <input type="hidden" name="id" value={productId} />
          <button
            type="submit"
            disabled={uploading || removing}
            className={`${secondaryButtonOnLight} disabled:opacity-60`}
          >
            {removing ? 'Retrait…' : "Retirer l'image"}
          </button>
        </form>
      )}

      {/* Un message par formulaire : chacun garde le sien */}
      <div aria-live="polite" className="mt-3 flex flex-col gap-2">
        {[uploadState, removeState].map((state, i) => (
          <div key={i}>
            {state.error && (
              <p role="alert" className="rounded-sm bg-danger-bg p-3 text-danger">
                {state.error}
              </p>
            )}
            {state.success && (
              <p role="status" className="rounded-sm bg-success-bg p-3 text-success">
                {state.success}
              </p>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}
