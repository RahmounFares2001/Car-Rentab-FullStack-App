import { Module, OnModuleInit } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AdminSchema } from '../../schemas/schemas';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { MailerService } from '../../common/services/mailer.service';

@Module({
  imports: [MongooseModule.forFeature([{ name: 'Admin', schema: AdminSchema }])],
  controllers: [AuthController],
  providers: [AuthService, MailerService],
  exports: [AuthService, MongooseModule],
})
export class AuthModule implements OnModuleInit {
  constructor(private readonly authService: AuthService) {}

  async onModuleInit() {
    await this.authService.initAdmin();
  }
}
