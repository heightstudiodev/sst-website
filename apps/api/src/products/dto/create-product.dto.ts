import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Length,
  Matches,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

// Plus grande valeur d'une colonne Int de PostgreSQL (entier 32 bits)
const MAX_INT32 = 2_147_483_647;

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);

// Slug laissé vide = « génère-le depuis le nom »
const trimOrUndefined = ({ value }: { value: unknown }) => {
  const trimmed = trim({ value });
  return trimmed === '' ? undefined : trimmed;
};

// Description vidée = « efface-la » (null en base), et pas « ne change rien »
const trimOrNull = ({ value }: { value: unknown }) => {
  const trimmed = trim({ value });
  return trimmed === '' ? null : trimmed;
};

// Liste blanche : seuls ces champs sont acceptés (forbidNonWhitelisted dans setupApp).
// imageUrl n'y est PAS : seule la route d'upload le modifie (anti mass assignment).
export class CreateProductDto {
  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  @Length(2, 120)
  name!: string;

  @Transform(trimOrUndefined)
  @IsOptional()
  @IsString()
  @Length(2, 100)
  @Matches(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, {
    message: 'Slug invalide : minuscules, chiffres et tirets simples uniquement (ex. tole-laminee)',
  })
  slug?: string;

  @Transform(trimOrNull)
  @IsOptional() // null accepté : description effacée
  @IsString()
  @MaxLength(2000)
  description?: string | null;

  @IsInt()
  @Min(1)
  @Max(MAX_INT32)
  categoryId!: number;

  // Pas de valeur par défaut ici : PartialType la recopierait dans le DTO de
  // modification, et un PATCH sans isVisible cacherait le produit. Le défaut
  // (caché) est appliqué par le service et par la base.
  @IsOptional()
  @IsBoolean()
  isVisible?: boolean;
}
