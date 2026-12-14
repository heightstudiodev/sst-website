import { describe, expect, it } from 'vitest';
import { slugify } from './slugify.js';

describe('slugify', () => {
  it.each([
    ['Tôle laminée à chaud', 'tole-laminee-a-chaud'],
    ['Poutrelle IPE 200', 'poutrelle-ipe-200'],
    ['  Fer   plat  ', 'fer-plat'],
    ['Tube Ø 40 x 2,5 mm', 'tube-40-x-2-5-mm'],
    ['--Cornière--', 'corniere'],
    ['ÉCROU Hexagonal', 'ecrou-hexagonal'],
    ['!!!', ''],
  ])('« %s » donne « %s »', (name, expected) => {
    expect(slugify(name)).toBe(expected);
  });

  it('respecte le format attendu par le DTO', () => {
    expect(slugify('Acier S235 — qualité « JR »')).toMatch(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
  });
});
