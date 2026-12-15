import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { CarDocument, ReservationDocument, UserDocument } from '../../schemas/schemas';

@Injectable()
export class DashboardService {
  constructor(
    @InjectModel('Car') private readonly carModel: Model<CarDocument>,
    @InjectModel('User') private readonly userModel: Model<UserDocument>,
    @InjectModel('Reservation') private readonly reservationModel: Model<ReservationDocument>,
  ) {}

  async getStats() {
    const now = new Date();
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

    const [totalVehicles, totalClients, activeClientIds, ongoingRentals, popularVehicles, recent] =
      await Promise.all([
        this.carModel.countDocuments(),
        this.userModel.countDocuments(),
        this.reservationModel.distinct('user', {
          status: { $in: ['confirmed', 'paid'] },
          pickupDate: { $gte: thirtyDaysAgo },
        }),
        this.reservationModel.countDocuments({
          status: { $in: ['confirmed'] },
          pickupDate: { $lte: now },
          dropoffDate: { $gte: now },
        }),
        this.reservationModel.aggregate([
          { $match: { status: { $in: ['confirmed'] } } },
          { $group: { _id: '$car', count: { $sum: 1 } } },
          { $sort: { count: -1 } },
          { $limit: 4 },
          {
            $lookup: {
              from: 'cars',
              localField: '_id',
              foreignField: '_id',
              as: 'car',
            },
          },
          { $unwind: '$car' },
          {
            $project: {
              nom: { $concat: ['$car.brand', ' ', '$car.model'] },
              locations: '$count',
            },
          },
        ]),
        this.reservationModel
          .find()
          .sort({ createdAt: -1 })
          .limit(6)
          .populate('user', 'fullName')
          .populate('car', 'brand model')
          .lean(),
      ]);

    const recentActivity = recent.map((res: any) => ({
      action:
        res.status === 'confirmed'
          ? 'Nouvelle location'
          : res.status === 'paid'
            ? 'Location payée'
            : res.status === 'cancelled'
              ? 'Location annulée'
              : res.status === 'rejected'
                ? 'Location rejetée'
                : res.status === 'completed'
                  ? 'Location complété'
                  : 'Location en attente',
      client: res.user?.fullName || 'N/A',
      vehicule: res.car ? `${res.car.brand} ${res.car.model}` : '-',
      time: this.formatTimeAgo(res.createdAt),
    }));

    return {
      success: true,
      data: {
        totalVehicles,
        totalClients,
        activeClients: activeClientIds.length,
        ongoingRentals,
        popularVehicles,
        recentActivity,
      },
    };
  }

  private formatTimeAgo(date: Date) {
    const now = new Date();
    const diffMs = now.getTime() - new Date(date).getTime();
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

    if (diffHours < 1) return 'Il y a quelques minutes';
    if (diffHours < 24) return `Il y a ${diffHours}h`;
    if (diffDays === 1) return 'Hier';
    return new Date(date).toLocaleDateString('fr-FR', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  }
}
