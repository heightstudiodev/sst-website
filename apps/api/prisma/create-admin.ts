import 'dotenv/config';                                   // lit DATABASE_URL dans .env
import argon2 from 'argon2';
import { input, password } from '@inquirer/prompts';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client.js';

// Son propre client Prisma, comme le seed : pas besoin de démarrer NestJS
const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

async function main() {
  // 1. Email, nettoyé : sans espaces, en minuscules (Admin@X.fr = admin@x.fr)
  const email = (
    await input({
      message: "Email de l'admin :",
      validate: (v) => /^\S+@\S+\.\S+$/.test(v) || 'Email invalide',
    })
  ).trim().toLowerCase();

  // 2. Mot de passe masqué, 12 caractères minimum
  const pwd = await password({
    message: 'Mot de passe (12 caractères minimum) :',
    mask: '*',
    validate: (v) => v.length >= 12 || '12 caractères minimum',
  });

  // 3. Confirmation, pour éviter une faute de frappe invisible
  const confirm = await password({ message: 'Confirme le mot de passe :', mask: '*' });
  if (pwd !== confirm) {
    throw new Error('Les mots de passe ne correspondent pas.');
  }

  // 4. LE moment clé : on hache. Seul le hash ira en base.
  //    argon2id : la variante recommandée. Le sel est ajouté automatiquement.
  const passwordHash = await argon2.hash(pwd, { type: argon2.argon2id });

  await prisma.adminUser.create({ data: { email, passwordHash } });
  console.log(`✅ Admin ${email} créé.`);   // jamais le mot de passe dans un log
}

try {
  await main();
} catch (error) {
  // P2002 = violation de @unique : cet email existe déjà
  if (typeof error === 'object' && error !== null && 'code' in error && error.code === 'P2002') {
    console.error('❌ Un admin existe déjà avec cet email.');
  } else {
    console.error('❌', error instanceof Error ? error.message : error);
  }
  process.exitCode = 1;                     // signale l'échec au terminal
} finally {
  await prisma.$disconnect();               // ferme toujours la connexion
}