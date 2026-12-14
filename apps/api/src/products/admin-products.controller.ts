import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Put,
  Query,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiBody, ApiConsumes } from '@nestjs/swagger';
import { memoryStorage } from 'multer';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { AdminProductsService, MAX_IMAGE_BYTES, type UploadedImage } from './admin-products.service.js';
import { CreateProductDto } from './dto/create-product.dto.js';
import { ListProductsQuery } from './dto/list-products.query.js';
import { UpdateProductDto } from './dto/update-product.dto.js';

// Le guard est posé sur la CLASSE : toutes les routes exigent un jeton valide.
// Les guards passent AVANT les intercepteurs : sans jeton, le fichier n'est même pas lu.
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('admin/products')
export class AdminProductsController {
  constructor(private readonly service: AdminProductsService) {}

  @Get() // GET /admin/products?categoryId=2&visible=false&page=1&limit=20
  findAll(@Query() query: ListProductsQuery) {
    return this.service.findAll(query);
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.service.findOne(id);
  }

  @Post()
  create(@Body() dto: CreateProductDto) {
    return this.service.create(dto);
  }

  @Patch(':id')
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateProductDto) {
    return this.service.update(id, dto);
  }

  // PUT : on REMPLACE l'image du produit (multipart/form-data, champ « image »)
  @Put(':id/image')
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      required: ['image'],
      properties: { image: { type: 'string', format: 'binary' } },
    },
  })
  @UseInterceptors(
    FileInterceptor('image', {
      storage: memoryStorage(), // jamais écrit tel quel sur le disque : on le ré-encode d'abord
      limits: { fileSize: MAX_IMAGE_BYTES, files: 1 }, // au-delà : 413, sans tout lire
    }),
  )
  setImage(
    @Param('id', ParseIntPipe) id: number,
    @UploadedFile() file: UploadedImage | undefined,
  ) {
    return this.service.setImage(id, file);
  }

  @Delete(':id/image')
  removeImage(@Param('id', ParseIntPipe) id: number) {
    return this.service.removeImage(id);
  }
}
