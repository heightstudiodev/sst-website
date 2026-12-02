import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,            // supprime les champs non prévus
      forbidNonWhitelisted: true, // et renvoie une erreur s'il y en a
      transform: true,            // convertit le JSON en objet typé
    }),
  );
  const config = new DocumentBuilder()
  .setTitle('API SST')
  .setDescription('Catalogue et demandes de devis')
  .setVersion('1.0')
  .build();
  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('docs', app, document);

  await app.listen(process.env.PORT ?? 3001);
}
await bootstrap();
