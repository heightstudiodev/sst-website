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
    name: 'Ferraille',
    slug: 'ferraille',
    description: 'Ferraille recyclée en bon état, triée et contrôlée avant expédition.',
    products: [
      {
        name: 'Ferraille lourde HMS 1 & 2',
        slug: 'ferraille-hms-1-2',
        description: 'Heavy Melting Steel : ferraille lourde issue de démolition et de chutes industrielles, pour les aciéries.',
      },
      {
        name: 'Ferraille broyée (shredded)',
        slug: 'ferraille-broyee',
        description: 'Ferraille passée au broyeur, dense et homogène, facile à charger et à fondre.',
      },
      {
        name: 'Ferraille en paquets (bundles)',
        slug: 'ferraille-paquets',
        description: 'Chutes de tôles fines compactées en paquets, pour un transport optimisé.',
      },
    ],
  },
  {
    name: 'Tôles',
    slug: 'toles',
    description: "Tôles d'acier pour l'industrie, la construction et la chaudronnerie.",
    products: [
      {
        name: 'Tôle laminée à chaud',
        slug: 'tole-laminee-a-chaud',
        description: 'Tôle en acier noir laminée à chaud, pour la construction métallique et les structures.',
      },
      {
        name: 'Tôle laminée à froid',
        slug: 'tole-laminee-a-froid',
        description: 'Tôle à surface lisse et épaisseur précise, pour la tôlerie et les pièces de précision.',
      },
      {
        name: 'Tôle galvanisée',
        slug: 'tole-galvanisee',
        description: 'Tôle revêtue de zinc, protégée contre la corrosion, pour la toiture et le bardage.',
      },
    ],
  },
  {
    name: 'Bobines',
    slug: 'bobines',
    description: "Bobines d'acier pour les usines de transformation et de découpe.",
    products: [
      {
        name: 'Bobine laminée à chaud',
        slug: 'bobine-laminee-a-chaud',
        description: 'Bobine HRC en acier laminé à chaud, matière première pour tubes, profilés et tôles.',
      },
      {
        name: 'Bobine laminée à froid',
        slug: 'bobine-laminee-a-froid',
        description: "Bobine CRC à finition lisse, pour l'électroménager, l'automobile et l'emballage.",
      },
      {
        name: 'Bobine galvanisée',
        slug: 'bobine-galvanisee',
        description: 'Bobine revêtue de zinc, pour la fabrication de toitures, de bardages et de profilés.',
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
