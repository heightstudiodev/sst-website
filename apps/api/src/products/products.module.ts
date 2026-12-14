import { Module } from '@nestjs/common';
import { ProductsController } from './products.controller.js';
import { ProductsService } from './products.service.js';
import { AdminProductsController } from './admin-products.controller.js';
import { AdminProductsService } from './admin-products.service.js';
import { PrismaModule } from '../prisma/prisma.module.js';
import { AuthModule } from '../auth/auth.module.js';

@Module({
  imports: [
    PrismaModule,
    AuthModule, // fournit JwtAuthGuard (et le JwtService dont il a besoin) aux routes admin
  ],
  controllers: [ProductsController, AdminProductsController],
  providers: [ProductsService, AdminProductsService],
})
export class ProductsModule {}
