import { Type } from 'class-transformer';
import { IsEnum, IsInt, IsOptional, Max, Min } from 'class-validator';
import { QuoteRequestStatus } from '../../generated/prisma/enums.js';

// Paramètres de l'URL : /admin/quote-requests?status=NEW&page=2&limit=20
export class ListQuoteRequestsQuery {
  @IsOptional()
  @IsEnum(QuoteRequestStatus)       // seulement NEW, IN_PROGRESS ou DONE
  status?: QuoteRequestStatus;

  @IsOptional()
  @Type(() => Number)               // dans une URL, tout arrive en texte : "2" → 2
  @IsInt()
  @Min(1)
  page: number = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)                         // plafond : impossible de demander 1 million de lignes
  limit: number = 20;
}
