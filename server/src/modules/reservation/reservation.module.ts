import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import {
  AdminSchema,
  CarSchema,
  ReservationSchema,
  UserSchema,
} from '../../schemas/schemas';
import { ReservationController } from './reservation.controller';
import { ReservationService } from './reservation.service';
import { UserUploadService } from '../../common/services/user-upload.service';
import { MailerService } from '../../common/services/mailer.service';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: 'Reservation', schema: ReservationSchema },
      { name: 'User', schema: UserSchema },
      { name: 'Car', schema: CarSchema },
      { name: 'Admin', schema: AdminSchema },
    ]),
  ],
  controllers: [ReservationController],
  providers: [ReservationService, UserUploadService, MailerService],
  exports: [MongooseModule],
})
export class ReservationModule {}
