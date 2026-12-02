import { Controller, Get, Param, ParseIntPipe } from '@nestjs/common';
import { ProductsService } from './products.service.js';

@Controller('products')
export class ProductsController {
  constructor(private readonly productsService: ProductsService) {}

  // GET /products/by-id/11 : deux segments, donc aucun conflit avec /products/:slug
  // ParseIntPipe : convertit "11" en nombre, et répond 400 si ce n'est pas un entier
  @Get('by-id/:id')
  findOneById(@Param('id', ParseIntPipe) id: number) {
    return this.productsService.findVisibleById(id);
  }

  @Get(':slug')                              // :slug = partie variable de l'URL
  findOne(@Param('slug') slug: string) {     // @Param = req.params.slug
    return this.productsService.findBySlug(slug);
  }
}
