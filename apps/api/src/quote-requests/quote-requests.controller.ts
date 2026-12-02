import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';
import { QuoteRequestsService } from './quote-requests.service.js';
import { CreateQuoteRequestDto } from './dto/create-quote-request.dto.js';

@Controller('quote-requests')
export class QuoteRequestsController {
  constructor(private readonly quoteRequestsService: QuoteRequestsService) {}

  // ThrottlerGuard sur cette route seulement (pas de garde global) :
  // 6e demande en 10 minutes → 429 avec l'en-tête Retry-After.
  @UseGuards(ThrottlerGuard)
  @Post() // POST /quote-requests → 201 Created par défaut
  create(@Body() dto: CreateQuoteRequestDto) {
    // Le ValidationPipe global a déjà vérifié le corps avec le DTO
    return this.quoteRequestsService.create(dto);
  }
}
