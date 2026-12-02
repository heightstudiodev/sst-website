import { Body, Controller, Post } from '@nestjs/common';
import { QuoteRequestsService } from './quote-requests.service.js';
import { CreateQuoteRequestDto } from './dto/create-quote-request.dto.js';

@Controller('quote-requests')
export class QuoteRequestsController {
  constructor(private readonly quoteRequestsService: QuoteRequestsService) {}

  @Post() // POST /quote-requests → 201 Created par défaut
  create(@Body() dto: CreateQuoteRequestDto) {
    // Le ValidationPipe global a déjà vérifié le corps avec le DTO
    return this.quoteRequestsService.create(dto);
  }
}
