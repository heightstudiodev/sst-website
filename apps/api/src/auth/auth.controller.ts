import { Body, Controller, HttpCode, Post, UseGuards } from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';
import { AuthService } from './auth.service.js';
import { LoginDto } from './dto/login.dto.js';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @UseGuards(ThrottlerGuard)   // 6e essai en 15 min → 429 Too Many Requests
  @Post('login')   // POST /auth/login
  @HttpCode(200)   // un POST renvoie 201 par défaut, mais une connexion ne « crée » rien
  login(@Body() dto: LoginDto) {
    return this.authService.login(dto);
  }
}