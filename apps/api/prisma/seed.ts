// Demo catalogue for development. Run with `npx prisma db seed`.
// Safe to run again: every row is upserted on its slug, so nothing is duplicated
// and existing rows are reset to the values below.
import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client.js';

type SeedProduct = { name: string; slug: string; description: string };
type SeedCategory = SeedProduct & { products: SeedProduct[] };

const catalogue: SeedCategory[] = [
  {
    name: 'Tôles',
    slug: 'toles',
    description:
      'Tôles acier pour la construction, la chaudronnerie et la serrurerie.',
    products: [
      {
        name: 'Tôle laminée à chaud',
        slug: 'tole-laminee-a-chaud',
        description:
          'Tôle en acier noir laminée à chaud, pour la construction métallique.',
      },
      {
        name: 'Tôle galvanisée',
        slug: 'tole-galvanisee',
        description: 'Tôle revêtue de zinc, protégée contre la corrosion.',
      },
      {
        name: 'Tôle larmée',
        slug: 'tole-larmee',
        description: 'Tôle antidérapante à relief, pour planchers et marches.',
      },
    ],
  },
  {
    name: 'Poutrelles',
    slug: 'poutrelles',
    description:
      'Profilés pour les structures porteuses et les charpentes métalliques.',
    products: [
      {
        name: 'Poutrelle IPE',
        slug: 'poutrelle-ipe',
        description:
          'Profilé en I à ailes parallèles, pour les poutres et linteaux.',
      },
      {
        name: 'Poutrelle HEA',
        slug: 'poutrelle-hea',
        description: 'Profilé en H à larges ailes, série légère.',
      },
      {
        name: 'Poutrelle HEB',
        slug: 'poutrelle-heb',
        description:
          'Profilé en H à larges ailes, série normale, pour les fortes charges.',
      },
    ],
  },
  {
    name: 'Tubes',
    slug: 'tubes',
    description:
      'Tubes acier pour la structure, la serrurerie et la mécanique.',
    products: [
      {
        name: 'Tube carré',
        slug: 'tube-carre',
        description:
          'Tube de section carrée, pour cadres, portails et structures légères.',
      },
      {
        name: 'Tube rond',
        slug: 'tube-rond',
        description:
          'Tube de section ronde, pour garde-corps et mains courantes.',
      },
      {
        name: 'Tube rectangulaire',
        slug: 'tube-rectangulaire',
        description:
          'Tube de section rectangulaire, pour ossatures et châssis.',
      },
    ],
  },
  {
    name: 'Barres',
    slug: 'barres',
    description: 'Barres pleines pour l’usinage, la forge et la serrurerie.',
    products: [
      {
        name: 'Rond plein',
        slug: 'rond-plein',
        description:
          'Barre pleine de section ronde, pour l’usinage et les axes.',
      },
      {
        name: 'Fer plat',
        slug: 'fer-plat',
        description:
          'Barre pleine de section rectangulaire, pour pattes et renforts.',
      },
    ],
  },
];

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

async function main() {
  let productCount = 0;

  // One transaction: if any row fails, nothing is written.
  await prisma.$transaction(async (tx) => {
    for (const { products, ...category } of catalogue) {
      await tx.category.upsert({
        where: { slug: category.slug },
        create: category,
        update: category,
      });

      for (const product of products) {
        // Seeded products are visible, otherwise the public site would be empty.
        const data = {
          ...product,
          isVisible: true,
          category: { connect: { slug: category.slug } },
        };
        await tx.product.upsert({
          where: { slug: product.slug },
          create: data,
          update: data,
        });
        productCount++;
      }
    }
  });

  console.log(
    `Seed terminé : ${catalogue.length} catégories, ${productCount} produits.`,
  );
}

try {
  await main();
} catch (error) {
  console.error('Seed échoué :', error);
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
