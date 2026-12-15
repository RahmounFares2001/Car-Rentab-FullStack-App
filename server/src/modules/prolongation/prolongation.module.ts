import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import {
  AdminSchema,
  CarSchema,
  ProlongationRequestSchema,
  ReservationSchema,
  UserSchema,
} from '../../schemas/schemas';
import { ProlongationController } from './prolongation.controller';
import { ProlongationService } from './prolongation.service';
import { ClicToPayService } from '../../common/services/clictopay.service';
import { MailerService } from '../../common/services/mailer.service';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: 'ProlongationRequest', schema: ProlongationRequestSchema },
      { name: 'Reservation', schema: ReservationSchema },
      { name: 'User', schema: UserSchema },
      { name: 'Car', schema: CarSchema },
      { name: 'Admin', schema: AdminSchema },
    ]),
  ],
  controllers: [ProlongationController],
  providers: [ProlongationService, ClicToPayService, MailerService],
})
export class ProlongationModule {}
