import { IsEnum } from 'class-validator';
import { QuoteRequestStatus } from '../../generated/prisma/enums.js';

// Corps du PATCH : { "status": "IN_PROGRESS" }
export class UpdateQuoteStatusDto {
  @IsEnum(QuoteRequestStatus)
  status!: QuoteRequestStatus;
}
