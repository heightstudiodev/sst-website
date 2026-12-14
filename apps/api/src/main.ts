import { mkdirSync } from 'node:fs';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import helmet from 'helmet';
import { AppModule } from './app.module.js';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { setupApp } from './setup-app.js';
import { UPLOADS_URL_PREFIX, getUploadDir } from './products/upload-dir.js';

async function bootstrap() {
  // NestExpressApplication : donne accès à useStaticAssets (servir des fichiers)
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  // En-têtes de sécurité HTTP (CSP, nosniff, anti-clickjacking…) sur toutes les réponses.
  // Placé avant tout le reste pour couvrir aussi /uploads et /docs.
  app.use(helmet());
  setupApp(app); // même configuration que dans les tests e2e

  // Images des produits : le dossier est créé s'il manque, puis servi en lecture seule.
  // Les fichiers sont des WebP ré-encodés par l'API, avec un nom unique (UUID).
  const uploadDir = getUploadDir();
  mkdirSync(uploadDir, { recursive: true });
  app.useStaticAssets(uploadDir, {
    prefix: UPLOADS_URL_PREFIX,
    index: false, // pas de liste du dossier
    dotfiles: 'deny', // jamais de fichier caché (.env…)
    // Nom unique = contenu qui ne change jamais : le navigateur peut le garder 1 an
    maxAge: '365d',
    immutable: true,
    setHeaders: (res) => {
      // Le navigateur doit croire le Content-Type, jamais « deviner » un script
      res.setHeader('X-Content-Type-Options', 'nosniff');
    },
  });

  const config = new DocumentBuilder()
  .setTitle('API SST')
  .setDescription('Catalogue et demandes de devis')
  .setVersion('1.0')
  .addBearerAuth()
  .build();
  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('docs', app, document);

  await app.listen(process.env.PORT ?? 3001);
}
await bootstrap();
