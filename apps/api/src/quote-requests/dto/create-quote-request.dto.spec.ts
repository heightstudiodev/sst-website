import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { describe, expect, it } from 'vitest';
import { CreateQuoteRequestDto } from './create-quote-request.dto.js';

// Fait la même chose que le ValidationPipe global : transforme le JSON reçu
// en instance du DTO, puis lance les décorateurs. Renvoie les champs en erreur.
async function invalidFields(body: Record<string, unknown>): Promise<string[]> {
  const dto = plainToInstance(CreateQuoteRequestDto, body);
  const errors = await validate(dto);
  return errors.map((e) => e.property);
}

// Une demande valide, que chaque test modifie sur un seul champ.
const valid = {
  name: 'Jean Dupont',
  phone: '06 12 34 56 78',
  email: 'jean@example.com',
  message: 'Je souhaite un devis pour 10 poutrelles IPE 200.',
  gdprConsent: true,
};

describe('CreateQuoteRequestDto', () => {
  it('accepte une demande générale minimale', async () => {
    expect(await invalidFields(valid)).toEqual([]);
  });

  it('accepte une demande complète (société + produit)', async () => {
    expect(
      await invalidFields({ ...valid, company: 'ACME', productId: 11 }),
    ).toEqual([]);
  });

  describe('name', () => {
    it.each([
      ['absent', undefined],
      ['vide', ''],
      ["fait seulement d'espaces", '   '],
      ['trop long (101 caractères)', 'a'.repeat(101)],
      ['pas une chaîne', 42],
    ])('refuse un nom %s', async (_label, name) => {
      expect(await invalidFields({ ...valid, name })).toEqual(['name']);
    });
  });

  describe('trim des champs texte', () => {
    it('enlève les espaces autour du nom, de la société et du message', () => {
      const dto = plainToInstance(CreateQuoteRequestDto, {
        ...valid,
        name: '  Jean Dupont  ',
        company: ' ACME ',
        message: '\n Bonjour \n',
      });
      expect(dto.name).toBe('Jean Dupont');
      expect(dto.company).toBe('ACME');
      expect(dto.message).toBe('Bonjour');
    });

    it("traite une société faite seulement d'espaces comme absente", async () => {
      const dto = plainToInstance(CreateQuoteRequestDto, { ...valid, company: '   ' });
      expect(dto.company).toBeUndefined();
      expect(await validate(dto)).toEqual([]);
    });
  });

  describe('company', () => {
    it('refuse une société de plus de 100 caractères', async () => {
      expect(
        await invalidFields({ ...valid, company: 'a'.repeat(101) }),
      ).toEqual(['company']);
    });
  });

  describe('phone', () => {
    it.each([
      '0612345678',
      '06 12 34 56 78',
      '06.12.34.56.78',
      '06-12-34-56-78',
      '+33 6 12 34 56 78',
      '+33612345678',
    ])('accepte « %s »', async (phone) => {
      expect(await invalidFields({ ...valid, phone })).toEqual([]);
    });

    it.each([
      ['que des tirets', '----------'],
      ['que des espaces', '          '],
      ['trop court (9 chiffres)', '061234567'],
      ['trop long (16 chiffres)', '0612345678901234'],
      ['avec des lettres', '06 12 AB 56 78'],
      ['deux séparateurs de suite', '06  12 34 56 78'],
      ['un « + » au milieu', '06+12345678'],
      ['absent', undefined],
    ])('refuse un téléphone %s', async (_label, phone) => {
      expect(await invalidFields({ ...valid, phone })).toEqual(['phone']);
    });
  });

  describe('email', () => {
    it.each([
      ['mal formé', 'jean.example.com'],
      ['sans domaine', 'jean@'],
      ['trop long', `${'a'.repeat(250)}@example.com`],
      ['absent', undefined],
    ])('refuse un email %s', async (_label, email) => {
      expect(await invalidFields({ ...valid, email })).toEqual(['email']);
    });
  });

  describe('message', () => {
    it.each([
      ['vide', ''],
      ["fait seulement d'espaces", '  \n  '],
      ['trop long (2001 caractères)', 'a'.repeat(2001)],
      ['absent', undefined],
    ])('refuse un message %s', async (_label, message) => {
      expect(await invalidFields({ ...valid, message })).toEqual(['message']);
    });
  });

  describe('gdprConsent', () => {
    it.each([
      ['false', false],
      ['absent', undefined],
      ['la chaîne "true"', 'true'],
      ['le nombre 1', 1],
    ])('refuse un consentement %s', async (_label, gdprConsent) => {
      expect(await invalidFields({ ...valid, gdprConsent })).toEqual([
        'gdprConsent',
      ]);
    });

    it('renvoie le message en français', async () => {
      const dto = plainToInstance(CreateQuoteRequestDto, {
        ...valid,
        gdprConsent: false,
      });
      const [error] = await validate(dto);
      expect(Object.values(error.constraints ?? {})).toContain(
        'Le consentement RGPD est obligatoire',
      );
    });
  });

  describe('website (honeypot)', () => {
    it('est accepté par la whitelist, vide ou rempli', async () => {
      expect(await invalidFields({ ...valid, website: '' })).toEqual([]);
      expect(await invalidFields({ ...valid, website: 'https://spam.example' })).toEqual([]);
    });

    it("traite une valeur faite d'espaces comme absente", () => {
      const dto = plainToInstance(CreateQuoteRequestDto, { ...valid, website: '   ' });
      expect(dto.website).toBeUndefined();
    });

    it('refuse plus de 200 caractères', async () => {
      expect(await invalidFields({ ...valid, website: 'a'.repeat(201) })).toEqual(['website']);
    });
  });

  describe('productId', () => {
    it('accepte le plus grand Int de PostgreSQL (2147483647)', async () => {
      expect(await invalidFields({ ...valid, productId: 2_147_483_647 })).toEqual([]);
    });

    it.each([
      ['null', null],
      ['trop grand pour un Int PostgreSQL', 2_147_483_648],
      ['0', 0],
      ['négatif', -1],
      ['décimal', 1.5],
      ['en texte', '11'],
    ])('refuse un productId %s', async (_label, productId) => {
      expect(await invalidFields({ ...valid, productId })).toEqual([
        'productId',
      ]);
    });
  });
});
