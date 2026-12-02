import {
  Equals,
  IsEmail,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  Min,
} from 'class-validator';

export class CreateQuoteRequestDto {
  @IsString()
  @IsNotEmpty()            // pas de chaîne vide
  @MaxLength(100)          // limite la taille (évite les abus)
  name!: string;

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

  @IsString()
  @IsNotEmpty()
  @MaxLength(2000)
  message!: string;

  @Equals(true, { message: 'Le consentement RGPD est obligatoire' })
  gdprConsent!: boolean;   // doit valoir exactement true

  @IsOptional()
  @IsInt()
  @Min(1)
  productId?: number;      // le produit concerné, s'il y en a un
}
