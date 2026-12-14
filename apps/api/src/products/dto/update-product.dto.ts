import { PartialType } from '@nestjs/swagger';
import { CreateProductDto } from './create-product.dto.js';

// Mêmes règles que la création, mais chaque champ devient facultatif (PATCH partiel).
// PartialType de @nestjs/swagger : la doc Swagger suit aussi.
export class UpdateProductDto extends PartialType(CreateProductDto) {}
