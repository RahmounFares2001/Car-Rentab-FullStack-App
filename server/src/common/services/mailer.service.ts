import { Injectable } from '@nestjs/common';

// Bridges existing mailer templates in utils/mailer into NestJS DI
@Injectable()
export class MailerService {
  async sendResetPasswordEmail(payload: { email: string; resetLink: string }) {
    const mod = await import('../../../utils/mailer/resetPasswordMailConfig.js');
    return mod.sendResetPasswordEmail(payload);
  }

  async sendConfirmationEmail(payload: any) {
    const mod = await import('../../../utils/mailer/sendConfirmationConfig.js');
    return mod.sendConfirmationEmail(payload);
  }

  async sendContactEmail(payload: any) {
    const mod = await import('../../../utils/mailer/sendContactConfig.js');
    return mod.sendContactEmail(payload);
  }

  async sendNewReservationNotification(payload: any) {
    const mod = await import('../../../utils/mailer/sendNewReservationNotification.js');
    return mod.sendNewReservationNotification(payload);
  }

  async sendPaymentLinkEmail(payload: any) {
    const mod = await import('../../../utils/mailer/sendPaymentLinkMailConfig.js');
    return mod.sendPaymentLinkEmail(payload);
  }

  async sendProlongationRequestNotification(payload: any) {
    const mod = await import('../../../utils/mailer/sendProlongationRequestNotification.js');
    return mod.sendProlongationRequestNotification(payload);
  }

  async sendProlongationRejectionEmail(payload: { email: string }) {
    const mod = await import('../../../utils/mailer/sendRejectionNotification.js');
    return mod.sendProlongationRejectionEmail(payload);
  }
}
