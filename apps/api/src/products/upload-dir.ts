import { resolve } from 'node:path';

// Dossier des images envoyées par l'admin (UPLOAD_DIR, « uploads » par défaut).
// Lu à chaque appel : le .env est chargé par ConfigModule après l'import des fichiers.
export function getUploadDir(): string {
  return resolve(process.env.UPLOAD_DIR || 'uploads');
}

// Préfixe des URL publiques des images (servies par main.ts)
export const UPLOADS_URL_PREFIX = '/uploads/';
