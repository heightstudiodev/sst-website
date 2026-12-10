import { Body, Controller, HttpCode, Post, UseGuards } from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';
import { AuthService } from './auth.service.js';
import { LoginDto } from './dto/login.dto.js';
import { JwtAuthGuard, type AdminRequest } from './jwt-auth.guard.js';
import { Get, Req } from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';


@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @UseGuards(ThrottlerGuard)   // 6e essai en 15 min → 429 Too Many Requests
  @Post('login')   // POST /auth/login
  @HttpCode(200)   // un POST renvoie 201 par défaut, mais une connexion ne « crée » rien
  login(@Body() dto: LoginDto) {
    return this.authService.login(dto);
  }

  @ApiBearerAuth()            // cadenas dans Swagger
  @UseGuards(JwtAuthGuard)
  @Get('me')                  // GET /auth/me
  me(@Req() req: AdminRequest) {
    return { id: req.admin.sub, email: req.admin.email };
  }
}