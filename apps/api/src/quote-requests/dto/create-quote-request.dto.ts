import { Transform } from 'class-transformer';
import {
  Equals,
  IsEmail,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  ValidateIf,
} from 'class-validator';

// Enlève les espaces au début et à la fin : « "   " » devient « "" »,
// que @IsNotEmpty refuse ensuite. Les valeurs non texte sont laissées
// telles quelles pour que @IsString les refuse.
const trim = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

// Pour un champ facultatif : une chaîne vide après trim compte comme absente.
const trimOrUndefined = ({ value }: { value: unknown }) => {
  const trimmed = trim({ value });
  return trimmed === '' ? undefined : trimmed;
};

// Plus grande valeur d'une colonne Int de PostgreSQL (entier 32 bits)
const MAX_INT32 = 2_147_483_647;

export class CreateQuoteRequestDto {
  @Transform(trim)
  @IsString()
  @IsNotEmpty()            // pas de chaîne vide (ni que des espaces, grâce au trim)
  @MaxLength(100)          // limite la taille (évite les abus)
  name!: string;

  @Transform(trimOrUndefined)
  @IsOptional()            // facultatif : peut être absent
  @IsString()
  @MaxLength(100)
  company?: string;

  // 10 à 15 chiffres, un « + » facultatif au début,
  // et au plus un séparateur (espace, point, tiret) entre deux chiffres
  @Matches(/^\+?\d(?:[ .-]?\d){9,14}$/, {
    message: 'Numéro de téléphone invalide',
  })
  phone!: string;

  @IsEmail({}, { message: 'Adresse email invalide' })
  @MaxLength(254)          // longueur maximale d'un email
  email!: string;

  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  @MaxLength(2000)
  message!: string;

  @Equals(true, { message: 'Le consentement RGPD est obligatoire' })
  gdprConsent!: boolean;   // doit valoir exactement true

  // Pas @IsOptional : il laisserait passer null, que Prisma refuse ensuite (500).
  // Ici, seul « absent » est accepté ; null est vérifié et donc refusé (400).
  @ValidateIf((o: CreateQuoteRequestDto) => o.productId !== undefined)
  @IsInt()
  @Min(1)
  @Max(MAX_INT32)          // au-delà, la colonne Int de PostgreSQL déborde
  productId?: number;      // le produit concerné, s'il y en a un

  // Honeypot (anti-spam) : champ invisible pour un humain, que seuls les robots
  // remplissent. Déclaré ici pour que la whitelist l'accepte ; jamais enregistré.
  @Transform(trimOrUndefined)
  @IsOptional()
  @IsString()
  @MaxLength(200)
  website?: string;
}
