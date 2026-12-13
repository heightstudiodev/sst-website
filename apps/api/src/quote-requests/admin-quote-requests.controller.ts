import { Body, Controller, Get, Param, ParseIntPipe, Patch, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { AdminQuoteRequestsService } from './admin-quote-requests.service.js';
import { ListQuoteRequestsQuery } from './dto/list-quote-requests.query.js';
import { UpdateQuoteStatusDto } from './dto/update-quote-status.dto.js';

// Le guard est posé sur la CLASSE : toutes les routes ci-dessous exigent un jeton valide,
// y compris celles qu'on ajoutera plus tard (impossible d'en oublier une).
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('admin/quote-requests')
export class AdminQuoteRequestsController {
  constructor(private readonly service: AdminQuoteRequestsService) {}

  @Get() // GET /admin/quote-requests?status=NEW&page=1&limit=20
  findAll(@Query() query: ListQuoteRequestsQuery) {
    return this.service.findAll(query);
  }

  @Get(':id') // GET /admin/quote-requests/12
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.service.findOne(id);
  }

  @Patch(':id/status') // PATCH /admin/quote-requests/12/status  { "status": "DONE" }
  updateStatus(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateQuoteStatusDto) {
    return this.service.updateStatus(id, dto.status);
  }
}
