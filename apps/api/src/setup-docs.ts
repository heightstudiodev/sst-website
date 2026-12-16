import type { INestApplication } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

// Documentation Swagger (/docs, /docs-json, /docs-yaml).
// En production, elle donnerait à n'importe qui la liste de toutes les routes,
// admin comprises : elle n'est montée que si ENABLE_DOCS vaut exactement "true".
// Fichier séparé de main.ts pour être testé en e2e (comme setup-app.ts).
export function setupDocs(app: INestApplication): void {
  const enabled =
    process.env.NODE_ENV !== 'production' || process.env.ENABLE_DOCS === 'true';
  if (!enabled) return;

  const config = new DocumentBuilder()
    .setTitle('API SST')
    .setDescription('Catalogue et demandes de devis')
    .setVersion('1.0')
    .addBearerAuth()
    .build();
  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('docs', app, document);
}
