import { Controller, Get, Param } from '@nestjs/common';
import { ProductsService } from './products.service.js';

@Controller('products')
export class ProductsController {
  constructor(private readonly productsService: ProductsService) {}

  @Get(':slug')                              // :slug = partie variable de l'URL
  findOne(@Param('slug') slug: string) {     // @Param = req.params.slug
    return this.productsService.findBySlug(slug);
  }
}