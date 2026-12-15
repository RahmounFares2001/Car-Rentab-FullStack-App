import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Cron } from '@nestjs/schedule';
import { Model } from 'mongoose';
import {
  CarDocument,
  ProlongationRequestDocument,
  ReservationDocument,
} from '../../schemas/schemas';
import { MailerService } from '../../common/services/mailer.service';

@Injectable()
export class CronService {
  constructor(
    @InjectModel('Car') private readonly carModel: Model<CarDocument>,
    @InjectModel('Reservation') private readonly reservationModel: Model<ReservationDocument>,
    @InjectModel('ProlongationRequest')
    private readonly prolongationModel: Model<ProlongationRequestDocument>,
    private readonly mailerService: MailerService,
  ) {}

  @Cron('0 8,14,20 * * *')
  async handleScheduledDailyJob() {
    try {
      await this.checkAndUpdateReservations();
    } catch (error) {
      console.error('Error in scheduled daily job:', error);
    }
  }

  async checkAndUpdateReservations() {
    const now = new Date();

    // Cancel expired pending reservations
    const expiredPending = await this.reservationModel.find({
      status: 'pending',
      dropoffDate: { $lt: now },
    });

    for (const reservation of expiredPending) {
      reservation.status = 'cancelled';
      await reservation.save();

      await this.carModel.updateOne(
        { _id: reservation.car, 'matriculations.plateNumber': reservation.matriculation },
        {
          $pull: {
            'matriculations.$.unavailablePeriods': { reservationId: reservation._id },
          },
        },
      );
    }

    // Mark active confirmed/paid reservations as rented
    const activeReservations = await this.reservationModel
      .find({
        status: { $in: ['confirmed', 'paid'] },
        pickupDate: { $lte: now },
        dropoffDate: { $gte: now },
      })
      .populate('car');

    for (const reservation of activeReservations) {
      if (!reservation.car) continue;
      await this.carModel.updateOne(
        { _id: (reservation.car as any)._id, 'matriculations.plateNumber': reservation.matriculation },
        { $set: { 'matriculations.$.status': 'rented' } },
      );
    }

    // Complete expired confirmed/paid reservations
    const expiredConfirmedPaid = await this.reservationModel
      .find({
        status: { $in: ['confirmed', 'paid'] },
        dropoffDate: { $lt: now },
      })
      .populate('car');

    for (const reservation of expiredConfirmedPaid) {
      reservation.status = 'completed';
      await reservation.save();

      if (!reservation.car) continue;
      await this.carModel.updateOne(
        { _id: (reservation.car as any)._id, 'matriculations.plateNumber': reservation.matriculation },
        {
          $set: { 'matriculations.$.status': 'available' },
          $pull: {
            'matriculations.$.unavailablePeriods': { reservationId: reservation._id },
          },
        },
      );
    }

    // Reject expired prolongations
    const expiredProlongations = await this.prolongationModel.find({
      status: { $in: ['pending', 'waiting_for_payment'] },
      newDropoffDate: { $lt: now },
    });

    for (const prolongation of expiredProlongations) {
      prolongation.status = 'rejected';
      const resDoc: any = await this.reservationModel
        .findOne({ orderId: prolongation.orderId }, { user: 1 })
        .populate('user');

      if (resDoc?.user?.email) {
        await this.mailerService.sendProlongationRejectionEmail({ email: resDoc.user.email });
      }
      await prolongation.save();
    }

    return {
      message: 'Daily job executed successfully',
      currentPage: 1,
      totalPages: 1,
    };
  }
}
