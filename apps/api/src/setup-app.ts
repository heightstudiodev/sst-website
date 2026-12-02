import { INestApplication, ValidationPipe } from '@nestjs/common';

// Configuration commune à la vraie app (main.ts) et aux tests e2e.
// Sans ce fichier, les tests e2e tourneraient sans ValidationPipe :
// ils accepteraient des demandes que la vraie API refuse.
export function setupApp(app: INestApplication): void {
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,            // supprime les champs non prévus
      forbidNonWhitelisted: true, // et renvoie une erreur s'il y en a
      transform: true,            // convertit le JSON en objet typé
    }),
  );
}
