import { IsEmail, IsString, MaxLength } from 'class-validator';

export class LoginDto {
  @IsEmail()
  @MaxLength(254)
  email!: string;

  @IsString()
  @MaxLength(200)   // évite qu'on envoie un mot de passe de 10 Mo à hacher (argon2 est lent exprès)
  password!: string;
}