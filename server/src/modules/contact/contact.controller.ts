import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { MailerService } from '../../common/services/mailer.service';
import { ContactDto } from './dto/contact.dto';

@Controller('contact')
export class ContactController {
  constructor(private readonly mailerService: MailerService) {}

  @Post()
  @HttpCode(200)
  async sendContact(@Body() dto: ContactDto) {
    try {
      await this.mailerService.sendContactEmail(dto);
      return {
        success: true,
        message: 'Votre message a été envoyé avec succès.',
      };
    } catch {
      return {
        success: false,
        message: "Impossible d'envoyer votre message.",
      };
    }
  }
}
