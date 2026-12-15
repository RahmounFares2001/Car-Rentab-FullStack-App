import {
  Body,
  Controller,
  Get,
  HttpCode,
  Post,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import { Response } from 'express';
import { AuthService } from './auth.service';
import { ForgotPasswordDto, LoginDto, ResetPasswordDto } from './dto/auth.dto';
import { AdminAuthGuard } from '../../common/guards/admin-auth.guard';

const COOKIE_OPTIONS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'strict' as const,
  path: '/',
};

@Controller()
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('auth/login')
  @HttpCode(200)
  async login(@Body() dto: LoginDto, @Res({ passthrough: true }) res: Response) {
    const { token } = await this.authService.login(dto);
    res.cookie('admin_token', token, {
      ...COOKIE_OPTIONS,
      maxAge: 60 * 60 * 1000,
    });
    return { message: 'Login successful' };
  }

  @Post('auth/logout')
  @UseGuards(AdminAuthGuard)
  @HttpCode(200)
  async logout(@Req() req: any, @Res({ passthrough: true }) res: Response) {
    res.clearCookie('admin_token', COOKIE_OPTIONS);
    return this.authService.logout(req.admin);
  }

  @Post('auth/forgot-password')
  @HttpCode(200)
  async forgotPassword(@Body() dto: ForgotPasswordDto) {
    return this.authService.sendResetEmail(dto.email);
  }

  @Post('auth/reset-password')
  @HttpCode(200)
  async resetPassword(@Body() dto: ResetPasswordDto) {
    return this.authService.resetPassword(dto);
  }

  @Get('verifyAdmin')
  @UseGuards(AdminAuthGuard)
  verifyAdmin(@Req() req: any) {
    return { success: true, admin: req.admin };
  }
}
