import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectConnection, InjectModel } from '@nestjs/mongoose';
import mongoose, { Connection, Model } from 'mongoose';
import { isValid, isSameDay } from 'date-fns';
import { CarDocument, ReservationDocument, UserDocument } from '../../schemas/schemas';
import { UserUploadService } from '../../common/services/user-upload.service';
import { MailerService } from '../../common/services/mailer.service';
import {
  CreateAdminReservationDto,
  ReservationQueryDto,
  UpdateReservationDto,
} from './dto/reservation.dto';

@Injectable()
export class ReservationService {
  constructor(
    @InjectConnection() private readonly connection: Connection,
    @InjectModel('Reservation') private readonly reservationModel: Model<ReservationDocument>,
    @InjectModel('User') private readonly userModel: Model<UserDocument>,
    @InjectModel('Car') private readonly carModel: Model<CarDocument>,
    private readonly userUploadService: UserUploadService,
    private readonly mailerService: MailerService,
  ) {}

  async findAll(query: ReservationQueryDto) {
    const { page = 1, limit = 10, search, status } = query;
    const filter: any = {};

    if (status && status !== 'all') {
      if (status === 'confirmed payée 30%') {
        filter.status = 'confirmed';
        filter.paymentPercentage = 30;
      } else if (status === 'confirmed payée 100%') {
        filter.status = 'confirmed';
        filter.paymentPercentage = 100;
      } else if (status === 'payée (30%) en attente de confirmation') {
        filter.status = 'paid';
        filter.paymentPercentage = 30;
      } else if (status === 'payée (100%) en attente de confirmation') {
        filter.status = 'paid';
        filter.paymentPercentage = 100;
      } else {
        filter.status = status;
      }
    }

    if (search) {
      const searchRegex = { $regex: search, $options: 'i' };
      const [matchingUsers, matchingCars] = await Promise.all([
        this.userModel.find({ $or: [{ fullName: searchRegex }, { email: searchRegex }] }).select('_id'),
        this.carModel.find({ $or: [{ brand: searchRegex }, { model: searchRegex }] }).select('_id'),
      ]);

      const userIds = matchingUsers.map((u) => u._id);
      const carIds = matchingCars.map((c) => c._id);

      if (userIds.length === 0 && carIds.length === 0) {
        return { success: true, data: [], total: 0, currentPage: Number(page), totalPages: 0 };
      }

      filter.$or = [];
      if (userIds.length > 0) filter.$or.push({ user: { $in: userIds } });
      if (carIds.length > 0) filter.$or.push({ car: { $in: carIds } });
    }

    const pageNum = Number(page);
    const limitNum = Number(limit);

    const [reservations, total] = await Promise.all([
      this.reservationModel
        .find(filter)
        .populate('user')
        .populate('car')
        .sort({ createdAt: -1 })
        .skip((pageNum - 1) * limitNum)
        .limit(limitNum)
        .lean(),
      this.reservationModel.countDocuments(filter),
    ]);

    return {
      success: true,
      data: reservations,
      total,
      currentPage: pageNum,
      totalPages: Math.ceil(total / limitNum),
    };
  }

  async findById(id: string) {
    if (!mongoose.isValidObjectId(id)) throw new BadRequestException('ID invalide');
    const reservation = await this.reservationModel
      .findById(id)
      .populate('user')
      .populate('car')
      .lean();
    if (!reservation) throw new NotFoundException('Réservation non trouvée');
    return { data: reservation };
  }

  async findActiveByLicenseId(licenseIDNumber: string) {
    const user = await this.userModel.findOne({ licenseIDNumber });
    if (!user) throw new NotFoundException('Utilisateur non trouvé');

    const reservations = await this.reservationModel
      .find({ user: user._id, status: { $in: ['confirmed'] } })
      .populate('user')
      .populate('car');

    return { message: 'Réservation active récupérée avec succès', data: reservations };
  }

  async create(
    dto: CreateAdminReservationDto,
    files: { identity?: Express.Multer.File[]; license?: Express.Multer.File[] },
  ) {
    const session = await this.connection.startSession();
    session.startTransaction();

    try {
      const isNewClient = dto.isNewClient === 'true' || dto.isNewClient === true;
      const parsedUser = typeof dto.user === 'string' ? JSON.parse(dto.user) : dto.user;

      let userRecord: UserDocument;
      if (isNewClient) {
        userRecord = await this.userUploadService.createUserWithDocs(parsedUser, files, session);
      } else {
        const userId = parsedUser?.id || parsedUser?._id || parsedUser;
        userRecord = await this.userModel.findById(userId).session(session);
        if (!userRecord) throw new NotFoundException('Utilisateur non trouvé');
      }

      const car = await this.carModel.findById(dto.car).session(session);
      if (!car) throw new NotFoundException('Véhicule non trouvé');

      const mat = car.matriculations.find((m) => m.plateNumber === dto.matriculation);
      if (!mat) throw new BadRequestException('Immatriculation non trouvée');
      if (mat.status === 'maintenance') {
        throw new BadRequestException("L'immatriculation sélectionnée est en maintenance");
      }

      const pickup = this.parseUTCDate(dto.pickupDate);
      const dropoff = this.parseUTCDate(dto.dropoffDate);
      if (!isValid(pickup) || !isValid(dropoff) || pickup >= dropoff) {
        throw new BadRequestException('Dates de réservation invalides');
      }

      const hasOverlap = (mat.unavailablePeriods || []).some((period) => {
        const pStart = this.parseUTCDate(period.startDate);
        const pEnd = this.parseUTCDate(period.endDate);
        return pickup <= pEnd && dropoff >= pStart;
      });
      if (hasOverlap) {
        throw new BadRequestException(
          "L'immatriculation sélectionnée n'est pas disponible pour les dates choisies",
        );
      }

      const status = (dto.status || 'pending') as any;
      const paymentPercentage = Number(dto.paymentPercentage || 0) as 0 | 30 | 100;

      const reservation = new this.reservationModel({
        user: userRecord._id,
        car: car._id,
        matriculation: dto.matriculation,
        pickupLocation: dto.pickupLocation,
        dropoffLocation: dto.dropoffLocation,
        pickupDate: pickup,
        dropoffDate: dropoff,
        pickupTime: dto.pickupTime,
        dropoffTime: dto.dropoffTime,
        flightNumber: dto.flightNumber || null,
        status,
        totalPrice: Number(dto.totalPrice),
        paymentPercentage,
        amountPaid: Number(dto.amountPaid || 0),
      });

      await reservation.save({ session });

      if (status === 'confirmed') {
        const pickupStr = pickup.toISOString().split('T')[0];
        const dropoffStr = dropoff.toISOString().split('T')[0];
        const today = new Date(
          Date.UTC(new Date().getUTCFullYear(), new Date().getUTCMonth(), new Date().getUTCDate()),
        );

        const updateOp: any = {
          $push: {
            'matriculations.$.unavailablePeriods': {
              startDate: pickupStr,
              endDate: dropoffStr,
              reservationId: reservation._id,
            },
          },
        };
        if (isSameDay(pickup, today)) {
          updateOp.$set = { 'matriculations.$.status': 'rented' };
        }

        await this.carModel.updateOne(
          { _id: car._id, 'matriculations.plateNumber': dto.matriculation },
          updateOp,
          { session },
        );
      }

      await session.commitTransaction();
      return { success: true, data: reservation };
    } catch (error) {
      await session.abortTransaction();
      throw error;
    } finally {
      session.endSession();
    }
  }

  async update(id: string, dto: UpdateReservationDto) {
    const session = await this.connection.startSession();
    session.startTransaction();

    try {
      const reservation = await this.reservationModel.findById(id).session(session);
      if (!reservation) throw new NotFoundException('Réservation non trouvée');

      const userId = typeof dto.user === 'object' && dto.user?._id ? dto.user._id : dto.user || reservation.user;
      const carId = typeof dto.car === 'object' && dto.car?._id ? dto.car._id : dto.car || reservation.car;
      const matriculation = dto.matriculation || reservation.matriculation;

      const pickup = dto.pickupDate ? this.parseUTCDate(dto.pickupDate) : reservation.pickupDate;
      const dropoff = dto.dropoffDate ? this.parseUTCDate(dto.dropoffDate) : reservation.dropoffDate;

      if (!isValid(pickup) || !isValid(dropoff) || pickup >= dropoff) {
        throw new BadRequestException('Dates de réservation invalides');
      }

      const [userExists, carDoc] = await Promise.all([
        this.userModel.findById(userId).session(session),
        this.carModel.findById(carId).session(session),
      ]);
      if (!userExists) throw new NotFoundException('Utilisateur non trouvé');
      if (!carDoc) throw new NotFoundException('Véhicule non trouvé');

      const matDoc = carDoc.matriculations.find((m) => m.plateNumber === matriculation);
      if (!matDoc) throw new BadRequestException('Immatriculation non trouvée');
      if (matDoc.status === 'maintenance') {
        throw new BadRequestException("L'immatriculation sélectionnée est en maintenance");
      }

      // Remove old unavailablePeriod for this reservation if needed
      if (reservation.matriculation) {
        await this.carModel.updateOne(
          { _id: reservation.car, 'matriculations.plateNumber': reservation.matriculation },
          { $pull: { 'matriculations.$.unavailablePeriods': { reservationId: id } } },
          { session },
        );
        if (reservation.status === 'confirmed') {
          await this.carModel.updateOne(
            { _id: reservation.car, 'matriculations.plateNumber': reservation.matriculation },
            { $set: { 'matriculations.$.status': 'available' } },
            { session },
          );
        }
      }

      const newStatus = (dto.status || reservation.status) as any;
      const newPickupStr = pickup.toISOString().split('T')[0];
      const newDropoffStr = dropoff.toISOString().split('T')[0];

      if (newStatus === 'confirmed') {
        const hasOverlap = (matDoc.unavailablePeriods || []).some((period) => {
          if (period.reservationId && period.reservationId.toString() === id) return false;
          const pStart = this.parseUTCDate(period.startDate);
          const pEnd = this.parseUTCDate(period.endDate);
          return pickup <= pEnd && dropoff >= pStart;
        });
        if (hasOverlap) {
          throw new BadRequestException(
            "L'immatriculation sélectionnée n'est pas disponible pour les dates choisies",
          );
        }

        await this.carModel.updateOne(
          { _id: carId, 'matriculations.plateNumber': matriculation },
          {
            $push: {
              'matriculations.$.unavailablePeriods': {
                startDate: newPickupStr,
                endDate: newDropoffStr,
                reservationId: reservation._id,
              },
            },
          },
          { session },
        );
      }

      reservation.user = userId;
      reservation.car = carId;
      reservation.matriculation = matriculation;
      reservation.pickupLocation = dto.pickupLocation ?? reservation.pickupLocation;
      reservation.dropoffLocation = dto.dropoffLocation ?? reservation.dropoffLocation;
      reservation.pickupDate = pickup;
      reservation.dropoffDate = dropoff;
      reservation.pickupTime = dto.pickupTime ?? reservation.pickupTime;
      reservation.dropoffTime = dto.dropoffTime ?? reservation.dropoffTime;
      reservation.status = newStatus;
      reservation.totalPrice = dto.totalPrice ?? reservation.totalPrice;
      reservation.paymentPercentage = (dto.paymentPercentage ?? reservation.paymentPercentage) as any;
      reservation.amountPaid = dto.amountPaid ?? reservation.amountPaid;
      if (dto.flightNumber !== undefined) reservation.flightNumber = dto.flightNumber;

      await reservation.save({ session });
      await session.commitTransaction();

      if (newStatus === 'confirmed') {
        const fmt = (d: Date) =>
          `${d.getDate().toString().padStart(2, '0')}/${(d.getMonth() + 1)
            .toString()
            .padStart(2, '0')}/${d.getFullYear()}`;
        try {
          await this.mailerService.sendConfirmationEmail({
            name: userExists.fullName || 'Client',
            email: userExists.email,
            subject: 'CONFIRMATION DE RÉSERVATION - RENT A CAR',
            dateDebut: fmt(pickup),
            dateFin: fmt(dropoff),
            modelVoiture: `${carDoc.brand} ${carDoc.model}`,
            locataire: userExists.fullName || 'Client',
            totaliteLoyer: `${reservation.totalPrice.toFixed(3)} dinars`,
            avance: `${reservation.amountPaid.toFixed(3)} dinars`,
            resteAPayer: `${(reservation.totalPrice - reservation.amountPaid).toFixed(3)} dinars`,
            dateEmission: fmt(new Date()),
          });
        } catch (err) {
          console.error('Confirmation email failed:', err);
        }
      }

      return { success: true, data: reservation };
    } catch (error) {
      await session.abortTransaction();
      throw error;
    } finally {
      session.endSession();
    }
  }

  async remove(id: string) {
    const reservation = await this.reservationModel.findByIdAndDelete(id);
    if (!reservation) throw new NotFoundException('Réservation non trouvée');

    if (reservation.car && reservation.matriculation) {
      await this.carModel.updateOne(
        { _id: reservation.car, 'matriculations.plateNumber': reservation.matriculation },
        {
          $pull: { 'matriculations.$.unavailablePeriods': { reservationId: id } },
          $set: { 'matriculations.$.status': 'available' },
        },
      );
    }

    return { success: true, message: 'Réservation supprimée avec succès' };
  }

  private parseUTCDate(dateInput: string | Date): Date {
    if (typeof dateInput === 'string' && dateInput.includes('T')) {
      const d = new Date(dateInput);
      return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
    }
    if (typeof dateInput === 'string') {
      const [y, m, day] = dateInput.split('-').map(Number);
      return new Date(Date.UTC(y, m - 1, day));
    }
    if (dateInput instanceof Date) {
      return new Date(Date.UTC(dateInput.getUTCFullYear(), dateInput.getUTCMonth(), dateInput.getUTCDate()));
    }
    throw new BadRequestException('Format de date invalide');
  }
}
