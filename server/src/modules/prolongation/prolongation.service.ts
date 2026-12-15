import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectConnection, InjectModel } from '@nestjs/mongoose';
import mongoose, { Connection, Model } from 'mongoose';
import {
  CarDocument,
  ProlongationRequestDocument,
  ReservationDocument,
  UserDocument,
} from '../../schemas/schemas';
import { ClicToPayService } from '../../common/services/clictopay.service';
import { MailerService } from '../../common/services/mailer.service';
import { CreateProlongationDto, UpdateProlongationDto } from './dto/prolongation.dto';

@Injectable()
export class ProlongationService {
  constructor(
    @InjectConnection() private readonly connection: Connection,
    @InjectModel('ProlongationRequest')
    private readonly prolongationModel: Model<ProlongationRequestDocument>,
    @InjectModel('Reservation') private readonly reservationModel: Model<ReservationDocument>,
    @InjectModel('User') private readonly userModel: Model<UserDocument>,
    @InjectModel('Car') private readonly carModel: Model<CarDocument>,
    private readonly clicToPayService: ClicToPayService,
    private readonly mailerService: MailerService,
  ) {}

  async create(dto: CreateProlongationDto) {
    if (!mongoose.isValidObjectId(dto.reservation)) {
      throw new BadRequestException('ID de réservation invalide ou manquant');
    }
    const newDropoff = new Date(dto.newDropoffDate);
    if (isNaN(newDropoff.getTime())) {
      throw new BadRequestException('Nouvelle date de restitution invalide ou manquante');
    }
    if (![0, 5, 10, 15].includes(dto.reduction)) {
      throw new BadRequestException('Réduction invalide');
    }

    const reservation: any = await this.reservationModel
      .findById(dto.reservation)
      .populate('car')
      .populate('user');

    if (!reservation) throw new NotFoundException('Réservation non trouvée');
    if (!['confirmed', 'paid'].includes(reservation.status)) {
      throw new BadRequestException(
        'La réservation doit être confirmée ou payée pour demander une prolongation',
      );
    }

    const currentDropoff = new Date(reservation.dropoffDate);
    if (newDropoff <= currentDropoff) {
      throw new BadRequestException(
        'La nouvelle date de restitution doit être postérieure à la date actuelle',
      );
    }

    const additionalDays = Math.ceil(
      (newDropoff.getTime() - currentDropoff.getTime()) / (1000 * 60 * 60 * 24),
    );

    await this.prolongationModel.create({
      reservation: dto.reservation,
      newDropoffDate: newDropoff,
      additionalDays,
    });

    await this.mailerService
      .sendProlongationRequestNotification({
        fullName: reservation.user?.fullName,
        email: reservation.user?.email,
        phone: reservation.user?.phone,
        carBrand: reservation.car?.brand,
        carModel: reservation.car?.model,
        carType: reservation.car?.type,
        currentDropoffDate: currentDropoff,
        newDropoffDate: newDropoff,
        additionalDays,
        totalPrice: dto.totalPrice,
        reduction: dto.reduction,
        reservationId: reservation._id.toString(),
      })
      .catch((err) => console.error('Prolongation admin notification error:', err.message));

    return { success: true };
  }

  async findAll(query: {
    page?: number;
    licenseIDNumber?: string;
    search?: string;
    status?: string;
  }) {
    const { page = 1, licenseIDNumber, status } = query;
    const limit = 10;
    const filter: any = {};

    if (status && status !== 'all') {
      filter.status = status;
    }

    if (licenseIDNumber) {
      const users = await this.userModel.find({ licenseIDNumber }).select('_id');
      const reservations = await this.reservationModel
        .find({ user: { $in: users.map((u) => u._id) } })
        .select('_id');
      const resIds = reservations.map((r) => r._id);
      if (resIds.length === 0) {
        return { success: true, data: [], total: 0, currentPage: Number(page), totalPages: 0 };
      }
      filter.reservation = { $in: resIds };
    }

    const pageNum = Number(page);
    const [requests, total] = await Promise.all([
      this.prolongationModel
        .find(filter)
        .populate({ path: 'reservation', populate: [{ path: 'user' }, { path: 'car' }] })
        .sort({ createdAt: -1 })
        .skip((pageNum - 1) * limit)
        .limit(limit),
      this.prolongationModel.countDocuments(filter),
    ]);

    return {
      success: true,
      data: requests,
      total,
      currentPage: pageNum,
      totalPages: Math.ceil(total / limit),
    };
  }

  async findById(id: string, licenseIDNumber?: string) {
    if (!mongoose.isValidObjectId(id)) {
      throw new BadRequestException('ID de demande de prolongation invalide');
    }

    const request: any = await this.prolongationModel.findById(id).populate({
      path: 'reservation',
      populate: [
        { path: 'user', select: 'fullName email licenseIDNumber' },
        { path: 'car', select: 'brand model pricePerDay' },
      ],
    });

    if (!request) throw new NotFoundException('Demande de prolongation non trouvée');

    if (licenseIDNumber && request.reservation?.user?.licenseIDNumber !== licenseIDNumber) {
      throw new ForbiddenException(
        'Le numéro de permis ne correspond pas au propriétaire de la réservation',
      );
    }

    return { success: true, data: request };
  }

  async remove(id: string) {
    if (!mongoose.isValidObjectId(id)) {
      throw new BadRequestException('ID de demande de prolongation invalide');
    }
    const deleted = await this.prolongationModel.findByIdAndDelete(id);
    if (!deleted) throw new NotFoundException('Demande de prolongation non trouvée');
    return { success: true, message: 'Demande de prolongation supprimée avec succès' };
  }

  async updateStatus(id: string, dto: UpdateProlongationDto) {
    const session = await this.connection.startSession();
    session.startTransaction();

    try {
      if (!mongoose.isValidObjectId(id)) {
        throw new BadRequestException('ID de demande de prolongation invalide');
      }

      const request: any = await this.prolongationModel
        .findById(id)
        .populate({
          path: 'reservation',
          populate: [{ path: 'user' }, { path: 'car' }],
        })
        .session(session);

      if (!request) throw new NotFoundException('Demande de prolongation non trouvée');
      const reservation = request.reservation;
      if (!reservation) throw new NotFoundException('Réservation associée non trouvée');

      if (dto.status === 'rejected') {
        request.status = 'rejected';
        await request.save({ session });
        await session.commitTransaction();

        if (reservation.user?.email) {
          await this.mailerService
            .sendProlongationRejectionEmail({ email: reservation.user.email })
            .catch(() => {});
        }

        return {
          success: true,
          data: { prolongation: request, reservation: null },
        };
      }

      if (dto.status !== 'accepted') {
        throw new BadRequestException('Statut invalide');
      }

      if (!['confirmed', 'paid'].includes(reservation.status)) {
        throw new BadRequestException(
          'La réservation doit être confirmée ou payée pour être prolongée',
        );
      }

      if (!dto.paymentMethod || !['en_agence', 'par_carte'].includes(dto.paymentMethod)) {
        throw new BadRequestException(
          "Méthode de paiement invalide. Doit être 'en_agence' ou 'par_carte'",
        );
      }

      const newDropoff = dto.newDropoffDate
        ? new Date(dto.newDropoffDate)
        : new Date(request.newDropoffDate);
      const currentDropoff = new Date(reservation.dropoffDate);
      const additionalDays = Math.ceil(
        (newDropoff.getTime() - currentDropoff.getTime()) / (1000 * 60 * 60 * 24),
      );
      if (additionalDays <= 0) {
        throw new BadRequestException('La nouvelle date doit être postérieure');
      }

      let additionalCost = additionalDays * (reservation.car?.pricePerDay || 0);
      if (additionalDays >= 4 && additionalDays <= 10) additionalCost *= 0.95;
      else if (additionalDays >= 11 && additionalDays <= 20) additionalCost *= 0.9;
      else if (additionalDays > 20) additionalCost *= 0.85;
      additionalCost = Math.round(additionalCost * 100) / 100;

      if (dto.paymentMethod === 'en_agence') {
        request.status = 'accepted';
        request.paymentStatus = 'paid';
        request.additionalDays = additionalDays;
        request.newDropoffDate = newDropoff;
        await request.save({ session });

        await this.extendReservationDates(reservation._id, newDropoff, additionalCost, session);
        await session.commitTransaction();

        return {
          success: true,
          data: { prolongation: request, reservation },
        };
      }

      // par_carte -> ClicToPay
      const user = reservation.user;
      if (!user?.fullName || !user?.email) {
        throw new BadRequestException('Données utilisateur incomplètes');
      }

      const orderId = new mongoose.Types.ObjectId().toString();
      request.orderId = orderId;
      request.status = 'waiting_for_payment';
      request.paymentStatus = 'unpaid';
      request.additionalDays = additionalDays;

      const clicToPay = await this.clicToPayService.registerOrder({
        orderNumber: orderId,
        amountMillimes: Math.round(additionalCost * 1000),
        returnUrl: `${process.env.BACKEND_URL}/api/prolongation/success-redirect?orderId=${orderId}&prolongation_id=${id}`,
        failUrl: process.env.ERROR_URL,
        description: `Prolongation ${reservation.car.brand} ${reservation.car.model} - ${additionalDays} jours`,
      });

      request.paymentRef = clicToPay.orderId;
      await request.save({ session });
      await session.commitTransaction();

      await this.mailerService
        .sendPaymentLinkEmail({
          email: user.email,
          fullName: user.fullName,
          paymentUrl: clicToPay.formUrl,
          amount: additionalCost,
          additionalDays,
        })
        .catch((err) => console.error('Payment link email error:', err));

      return {
        success: true,
        data: { prolongation: request, reservation },
        payUrl: clicToPay.formUrl,
      };
    } catch (error) {
      await session.abortTransaction();
      throw error;
    } finally {
      session.endSession();
    }
  }

  async handleSuccessRedirect(query: any): Promise<string> {
    const errorUrl = process.env.ERROR_URL;
    const successUrl = process.env.SUCCESS_URL_PROLONGATION;

    let merchantOrderId = query.orderId;
    let clicToPayOrderId: string | null = null;
    if (Array.isArray(merchantOrderId)) {
      clicToPayOrderId = merchantOrderId[merchantOrderId.length - 1];
      merchantOrderId = merchantOrderId[0];
    }

    const prolongationId = query.prolongation_id;
    if (!merchantOrderId || !prolongationId) {
      return `${errorUrl}?error=missing_params`;
    }

    let paymentRef = clicToPayOrderId;
    if (!paymentRef || paymentRef.length < 30) {
      const reqDoc = await this.prolongationModel.findOne({
        _id: prolongationId,
        orderId: merchantOrderId,
      });
      if (!reqDoc?.paymentRef) return `${errorUrl}?error=prolongation_not_found`;
      paymentRef = reqDoc.paymentRef;
    }

    const data = await this.clicToPayService.getOrderStatus(paymentRef);
    if (data.orderStatus !== 2 || Number(data.actionCode) !== 0) {
      return `${errorUrl}?error=payment_not_confirmed&orderStatus=${data.orderStatus}`;
    }

    const frontendUrl = new URL(successUrl);
    frontendUrl.searchParams.set('payment_ref', paymentRef);
    frontendUrl.searchParams.set('orderId', merchantOrderId);
    frontendUrl.searchParams.set('prolongation_id', prolongationId);
    return frontendUrl.toString();
  }

  async confirmProlongation(paymentRef: string, orderId: string, prolongationId: string) {
    if (!paymentRef || !orderId || !mongoose.Types.ObjectId.isValid(prolongationId)) {
      throw new BadRequestException('Invalid confirmation parameters');
    }

    const request: any = await this.prolongationModel
      .findOne({ _id: prolongationId, orderId, paymentRef })
      .populate('reservation');

    if (!request) {
      throw new NotFoundException('Prolongation request not found');
    }

    if (request.status === 'accepted' && request.paymentStatus === 'paid') {
      return { message: 'Prolongation already confirmed', prolongationId: request._id };
    }

    const data = await this.clicToPayService.getOrderStatus(paymentRef);
    if (data.orderStatus !== 2 || Number(data.actionCode) !== 0) {
      throw new BadRequestException('Payment not completed');
    }

    request.status = 'accepted';
    request.paymentStatus = 'paid';
    await request.save();

    if (request.reservation) {
      await this.extendReservationDates(request.reservation._id, request.newDropoffDate, 0);
    }

    return { message: 'Prolongation confirmed successfully', prolongationId: request._id };
  }

  private async extendReservationDates(
    reservationId: any,
    newDropoffDate: Date,
    additionalCost: number,
    session?: mongoose.ClientSession,
  ) {
    const reservation = await this.reservationModel.findById(reservationId).session(session || null);
    if (!reservation) return;

    reservation.dropoffDate = newDropoffDate;
    if (additionalCost > 0) {
      reservation.totalPrice += additionalCost;
      reservation.amountPaid += additionalCost;
    }
    await reservation.save({ session: session || undefined });

    if (reservation.car && reservation.matriculation) {
      const dropoffStr = newDropoffDate.toISOString().split('T')[0];
      await this.carModel.updateOne(
        {
          _id: reservation.car,
          'matriculations.plateNumber': reservation.matriculation,
          'matriculations.unavailablePeriods.reservationId': reservation._id,
        },
        {
          $set: { 'matriculations.$.unavailablePeriods.$[elem].endDate': dropoffStr },
        },
        {
          arrayFilters: [{ 'elem.reservationId': reservation._id }],
          session: session || undefined,
        },
      );
    }
  }
}
