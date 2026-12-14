import { IsEnum, IsOptional } from 'class-validator';
import { QuoteRequestStatus } from '../../generated/prisma/enums.js';

// Paramètres de l'URL : /admin/quote-requests/export?status=NEW
// Pas de page ni de limite : l'export prend tout (dans la limite de MAX_EXPORT_ROWS).
export class ExportQuoteRequestsQuery {
  @IsOptional()
  @IsEnum(QuoteRequestStatus) // seulement NEW, IN_PROGRESS ou DONE
  status?: QuoteRequestStatus;
}
