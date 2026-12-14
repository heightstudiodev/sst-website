import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, Max, Min } from 'class-validator';

const MAX_INT32 = 2_147_483_647;

// Paramètres de l'URL : /admin/products?categoryId=2&visible=false&page=1&limit=20
export class ListProductsQuery {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(MAX_INT32)
  categoryId?: number;

  // Gardé en texte : @Type(() => Boolean) transformerait "false" en true
  // (toute chaîne non vide est « vraie » en JavaScript).
  @IsOptional()
  @IsIn(['true', 'false'])
  visible?: 'true' | 'false';

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page: number = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100) // plafond : impossible de demander 1 million de lignes
  limit: number = 20;
}
