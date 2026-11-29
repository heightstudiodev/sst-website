// Décorateurs pour déclarer un contrôleur et une route GET
import { Controller, Get } from '@nestjs/common';
// Le service qui fait le travail
import { CategoriesService } from './categories.service.js';

// Toutes les routes de cette classe commencent par /categories
// (équivalent de app.use('/categories', router))
@Controller('categories')
export class CategoriesController {
  // Injection : NestJS fournit le CategoriesService
  constructor(private readonly categoriesService: CategoriesService) {}

  // Répond à GET /categories (pas de chemin en plus)
  @Get()
  findAll() {
    // Délègue au service, renvoie son résultat.
    // NestJS attend la Promise, transforme en JSON
    // et répond avec le code 200 : pas de res.json()
    return this.categoriesService.findAll();
  }
}
