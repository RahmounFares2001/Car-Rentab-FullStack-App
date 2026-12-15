import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectConnection, InjectModel } from '@nestjs/mongoose';
import mongoose, { Connection, Model } from 'mongoose';
import { isValid, parseISO } from 'date-fns';
import { CarDocument, ReservationDocument, UserDocument } from '../../schemas/schemas';
import { UserUploadService } from '../../common/services/user-upload.service';
import { ClicToPayService } from '../../common/services/clictopay.service';
import { MailerService } from '../../common/services/mailer.service';

@Injectable()
export class ClientReservationService {
  constructor(
    @InjectConnection() private readonly connection: Connection,
    @InjectModel('Reservation') private readonly reservationModel: Model<ReservationDocument>,
    @InjectModel('User') private readonly userModel: Model<UserDocument>,
    @InjectModel('Car') private readonly carModel: Model<CarDocument>,
    private readonly userUploadService: UserUploadService,
    private readonly clicToPayService: ClicToPayService,
    private readonly mailerService: MailerService,
  ) {}

  async createClientReservation(
    body: any,
    files: { identity?: Express.Multer.File[]; license?: Express.Multer.File[] },
  ) {
    const session = await this.connection.startSession();
    session.startTransaction();

    try {
      const userData = body.user || {};
      const user = {
        id: userData.id ? String(userData.id).trim() : '',
        fullName: userData.fullName ? String(userData.fullName).trim() : '',
        email: userData.email ? String(userData.email).trim() : '',
        phone: userData.phone ? String(userData.phone).trim() : '',
        isNewClient: userData.isNewClient === 'true' || userData.isNewClient === true,
        licenseIDNumber: userData.licenseIDNumber ? String(userData.licenseIDNumber).trim() : '',
      };

      const {
        carId,
        matriculation,
        pickupLocation,
        dropoffLocation,
        pickupDate,
        dropoffDate,
        pickupTime,
        dropoffTime,
        flightNumber,
        paymentPercentage,
        currency: requestedCurrency,
      } = body;

      if (
        !user.fullName ||
        !user.email ||
        !user.phone ||
        !carId ||
        !matriculation ||
        !pickupLocation ||
        !dropoffLocation ||
        !pickupDate ||
        !dropoffDate ||
        !pickupTime ||
        !dropoffTime ||
        !paymentPercentage
      ) {
        throw new BadRequestException('All required fields must be provided');
      }

      if (!mongoose.Types.ObjectId.isValid(carId)) {
        throw new BadRequestException('Invalid car ID format');
      }

      const paymentPercentageNum = Number(paymentPercentage);
      if (![30, 100].includes(paymentPercentageNum)) {
        throw new BadRequestException('Payment percentage must be 30 or 100');
      }

      const parseUTCDate = (dateStr: string) => {
        const [y, m, d] = dateStr.split('-').map(Number);
        return new Date(Date.UTC(y, m - 1, d));
      };

      const start = parseUTCDate(pickupDate);
      const end = parseUTCDate(dropoffDate);
      if (!isValid(start) || !isValid(end)) {
        throw new BadRequestException('Invalid date format');
      }
      if (end <= start) {
        throw new BadRequestException('Dropoff date must be after pickup date');
      }

      const diffDays = Math.ceil((end.getTime() - start.getTime()) / (1000 * 3600 * 24));
      if (diffDays < 3) {
        throw new BadRequestException('Reservation must be at least 3 days');
      }

      let userRecord: UserDocument;
      if (user.isNewClient) {
        if (!user.licenseIDNumber) {
          throw new BadRequestException('License ID is required for new clients');
        }
        userRecord = await this.userUploadService.createUserWithDocs(user, files, session);
      } else {
        if (!user.id) throw new BadRequestException('User ID is required for existing clients');
        userRecord = await this.userModel.findById(user.id).session(session);
        if (!userRecord) throw new NotFoundException('User not found');
      }

      const car = await this.carModel.findById(carId).session(session);
      if (!car) throw new NotFoundException('Car not found');

      const selectedMat = car.matriculations.find((m) => m.plateNumber === matriculation);
      if (!selectedMat) {
        throw new BadRequestException('Selected matriculation does not exist for this car');
      }

      const hasOverlap = (selectedMat.unavailablePeriods || []).some((period) => {
        const pStart = parseISO(period.startDate);
        const pEnd = parseISO(period.endDate);
        return isValid(pStart) && isValid(pEnd) && start <= pEnd && end >= pStart;
      });
      if (hasOverlap) {
        throw new BadRequestException(
          "L'immatriculation sélectionnée n'est pas disponible pour les dates choisies",
        );
      }

      let totalPriceTND = diffDays * car.pricePerDay;
      if (diffDays >= 4 && diffDays <= 10) totalPriceTND *= 0.95;
      else if (diffDays >= 11 && diffDays <= 20) totalPriceTND *= 0.9;
      else if (diffDays > 20) totalPriceTND *= 0.85;
      totalPriceTND = Math.round(totalPriceTND * 100) / 100;

      const paymentAmountTND = paymentPercentageNum === 30 ? totalPriceTND * 0.3 : totalPriceTND;
      const paymentAmountSmallestUnit = Math.round(paymentAmountTND * 1000);

      const orderId = new mongoose.Types.ObjectId().toString();
      const reservationId = new mongoose.Types.ObjectId().toString();
      const currency = requestedCurrency || 'TND';

      const reservation = new this.reservationModel({
        _id: reservationId,
        user: userRecord._id,
        car: carId,
        matriculation: selectedMat.plateNumber,
        pickupLocation,
        dropoffLocation,
        pickupDate: start,
        dropoffDate: end,
        pickupTime,
        dropoffTime,
        flightNumber: flightNumber || null,
        status: 'pending',
        totalPrice: totalPriceTND,
        paymentPercentage: paymentPercentageNum,
        amountPaid: 0,
        paymentRef: null,
        orderId,
      });

      await reservation.save({ session });

      const description = `Reservation for ${car.brand} ${car.model}, ${paymentPercentageNum}% payment, user ${userRecord._id}`;
      const backendUrl = process.env.BACKEND_URL;

      const clicToPay = await this.clicToPayService.registerOrder({
        orderNumber: orderId,
        amountMillimes: paymentAmountSmallestUnit,
        returnUrl: `${backendUrl}/api/clientReservation/success-redirect?orderId=${orderId}&reservation_id=${reservationId}`,
        failUrl: `${backendUrl}/api/clientReservation/fail-redirect?orderId=${orderId}&reservation_id=${reservationId}`,
        description,
      });

      reservation.paymentRef = clicToPay.orderId;
      await reservation.save({ session });

      await session.commitTransaction();

      return {
        success: true,
        data: {
          user: userRecord._id,
          car: carId,
          matriculation: selectedMat.plateNumber,
          pickupLocation,
          dropoffLocation,
          pickupDate: start.toISOString(),
          dropoffDate: end.toISOString(),
          pickupTime,
          dropoffTime,
          flightNumber: flightNumber || null,
          totalPrice: totalPriceTND,
          paymentPercentage: paymentPercentageNum,
          amountPaid: 0,
          currency,
          paymentRef: clicToPay.orderId,
          orderId,
          reservationId,
        },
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
    const successUrl = process.env.SUCCESS_URL;

    let merchantOrderId = query.orderId;
    let clicToPayOrderId: string | null = null;

    if (Array.isArray(merchantOrderId)) {
      clicToPayOrderId = merchantOrderId[merchantOrderId.length - 1];
      merchantOrderId = merchantOrderId[0];
    }

    const reservationId = query.reservation_id;
    if (!merchantOrderId || !reservationId) {
      return `${errorUrl}?error=missing_params`;
    }

    let paymentRef = clicToPayOrderId;
    if (!paymentRef || paymentRef.length < 30) {
      const reservation = await this.reservationModel.findOne({
        _id: reservationId,
        orderId: merchantOrderId,
      });
      if (!reservation?.paymentRef) {
        return `${errorUrl}?error=reservation_not_found`;
      }
      paymentRef = reservation.paymentRef;
    }

    const data = await this.clicToPayService.getOrderStatus(paymentRef);
    if (data.orderStatus !== 2 || Number(data.actionCode) !== 0) {
      return `${errorUrl}?error=payment_not_confirmed&orderStatus=${data.orderStatus}`;
    }

    const frontendUrl = new URL(successUrl);
    frontendUrl.searchParams.set('payment_ref', paymentRef);
    frontendUrl.searchParams.set('orderId', merchantOrderId);
    frontendUrl.searchParams.set('reservation_id', reservationId);
    return frontendUrl.toString();
  }

  async handleFailRedirect(query: any): Promise<string> {
    const errorUrl = process.env.ERROR_URL;

    let merchantOrderId = query.orderId;
    let clicToPayOrderId: string | null = null;
    if (Array.isArray(merchantOrderId)) {
      clicToPayOrderId = merchantOrderId[merchantOrderId.length - 1];
      merchantOrderId = merchantOrderId[0];
    }

    const reservationId = query.reservation_id;
    if (!merchantOrderId || !reservationId) {
      return `${errorUrl}?error=missing_params`;
    }

    let paymentRef = clicToPayOrderId;
    if (!paymentRef || paymentRef.length < 30) {
      const reservation = await this.reservationModel.findOne({
        _id: reservationId,
        orderId: merchantOrderId,
      });
      if (reservation?.paymentRef) paymentRef = reservation.paymentRef;
    }

    if (!paymentRef) {
      return `${errorUrl}?error=no_payment_ref`;
    }

    await this.clicToPayService.getOrderStatus(paymentRef).catch(() => {});

    const frontendUrl = new URL(errorUrl);
    frontendUrl.searchParams.set('payment_ref', paymentRef);
    frontendUrl.searchParams.set('orderId', merchantOrderId);
    frontendUrl.searchParams.set('reservation_id', reservationId);
    frontendUrl.searchParams.set('status', 'refused');
    return frontendUrl.toString();
  }

  async confirmPayment(paymentRef: string, orderId: string, reservationId: string) {
    if (!paymentRef || paymentRef === '${paymentRef}') {
      throw new BadRequestException('Invalid payment reference');
    }
    if (!orderId) throw new BadRequestException('Invalid order ID');
    if (!reservationId || !mongoose.Types.ObjectId.isValid(reservationId)) {
      throw new BadRequestException('Invalid reservation ID');
    }

    const reservation = await this.reservationModel.findOne({
      _id: reservationId,
      orderId,
      paymentRef,
    });
    if (!reservation) {
      throw new BadRequestException('Reservation not found or does not match orderId and paymentRef');
    }

    if (reservation.status === 'paid') {
      return { message: 'Reservation already confirmed', reservationId: reservation._id };
    }

    const data = await this.clicToPayService.getOrderStatus(paymentRef);
    if (data.orderStatus !== 2 || Number(data.actionCode) !== 0) {
      throw new BadRequestException('Payment not completed, reservation remains pending');
    }

    const car = await this.carModel.findById(reservation.car);
    if (!car) throw new NotFoundException('Car not found');

    const expectedAmount =
      reservation.paymentPercentage === 30 ? reservation.totalPrice * 0.3 : reservation.totalPrice;

    reservation.status = 'paid';
    reservation.amountPaid = expectedAmount;
    await reservation.save();

    const user = await this.userModel.findById(reservation.user);
    if (user) {
      const fmt = (d: Date) =>
        `${d.getDate().toString().padStart(2, '0')}/${(d.getMonth() + 1)
          .toString()
          .padStart(2, '0')}/${d.getFullYear()}`;

      await this.mailerService
        .sendConfirmationEmail({
          name: user.fullName || 'Client',
          email: user.email,
          subject: 'CONFIRMATION DE RÉSERVATION - RENT A CAR',
          dateDebut: fmt(reservation.pickupDate),
          dateFin: fmt(reservation.dropoffDate),
          modelVoiture: `${car.brand} ${car.model}`,
          locataire: user.fullName || 'Client',
          totaliteLoyer: `${reservation.totalPrice.toFixed(3)} dinars`,
          avance: `${reservation.amountPaid.toFixed(3)} dinars`,
          resteAPayer: `${(reservation.totalPrice - reservation.amountPaid).toFixed(3)} dinars`,
          dateEmission: fmt(new Date()),
        })
        .catch((err) => console.error('Email error:', err.message));

      await this.mailerService
        .sendNewReservationNotification({
          fullName: user.fullName,
          email: user.email,
          phone: user.phone,
          pickupLocation: reservation.pickupLocation,
          dropoffLocation: reservation.dropoffLocation,
          pickupDate: reservation.pickupDate,
          dropoffDate: reservation.dropoffDate,
          pickupTime: reservation.pickupTime,
          dropoffTime: reservation.dropoffTime,
          flightNumber: reservation.flightNumber,
          totalPrice: reservation.totalPrice,
          carBrand: car.brand,
          carModel: car.model,
          carType: car.type,
        })
        .catch((err) => console.error('Admin notification error:', err.message));
    }

    return {
      message: 'Reservation confirmed successfully',
      reservationId: reservation._id,
    };
  }
}
