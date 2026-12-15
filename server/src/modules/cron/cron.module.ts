import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import {
  CarSchema,
  ProlongationRequestSchema,
  ReservationSchema,
} from '../../schemas/schemas';
import { CronController } from './cron.controller';
import { CronService } from './cron.service';
import { MailerService } from '../../common/services/mailer.service';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: 'Car', schema: CarSchema },
      { name: 'Reservation', schema: ReservationSchema },
      { name: 'ProlongationRequest', schema: ProlongationRequestSchema },
    ]),
  ],
  controllers: [CronController],
  providers: [CronService, MailerService],
})
export class CronModule {}
