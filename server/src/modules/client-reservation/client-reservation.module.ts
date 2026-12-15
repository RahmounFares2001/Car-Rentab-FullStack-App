import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { CarSchema, ReservationSchema, UserSchema } from '../../schemas/schemas';
import { ClientReservationController } from './client-reservation.controller';
import { ClientReservationService } from './client-reservation.service';
import { UserUploadService } from '../../common/services/user-upload.service';
import { ClicToPayService } from '../../common/services/clictopay.service';
import { MailerService } from '../../common/services/mailer.service';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: 'Reservation', schema: ReservationSchema },
      { name: 'User', schema: UserSchema },
      { name: 'Car', schema: CarSchema },
    ]),
  ],
  controllers: [ClientReservationController],
  providers: [ClientReservationService, UserUploadService, ClicToPayService, MailerService],
})
export class ClientReservationModule {}
