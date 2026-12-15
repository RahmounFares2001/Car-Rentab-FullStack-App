import mongoose, { Document, Schema } from 'mongoose';

export interface UserDocument extends Document {
  fullName: string;
  email: string;
  phone: string;
  identityDocUrl?: string;
  licenseUrl?: string;
  licenseIDNumber?: string;
  createdAt: Date;
}

export const UserSchema = new Schema({
  fullName: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  phone: { type: String, required: true },
  identityDocUrl: { type: String },
  licenseUrl: { type: String },
  licenseIDNumber: { type: String, unique: true },
  createdAt: { type: Date, default: Date.now },
});

export interface AdminDocument extends Document {
  email: string;
  password: string;
  isAdmin: boolean;
  isActive: boolean;
  tokenVersion: number;
  createdAt: Date;
  resetPasswordToken?: string;
  resetPasswordExpires?: Date;
}

export const AdminSchema = new Schema({
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true, select: false },
  isAdmin: { type: Boolean, default: true },
  isActive: { type: Boolean, default: true },
  tokenVersion: { type: Number, default: 0 },
  createdAt: { type: Date, default: Date.now },
  resetPasswordToken: { type: String, select: false, index: true },
  resetPasswordExpires: { type: Date, select: false },
});

export interface CarDocument extends Omit<Document, 'model'> {
  brand: string;
  model: string;
  type: 'economique' | 'SUV' | 'luxe';
  pricePerDay: number;
  imageUrls: string[];
  fuel: 'essence' | 'diesel' | 'électrique' | 'hybride';
  seats: number;
  transmission: 'auto' | 'manuelle';
  year: number;
  matriculations: {
    plateNumber: string;
    status: 'available' | 'rented' | 'maintenance';
    unavailablePeriods: {
      startDate: string;
      endDate: string;
      reservationId?: mongoose.Types.ObjectId;
    }[];
  }[];
  createdAt: Date;
}

export const CarSchema = new Schema({
  brand: { type: String, required: true },
  model: { type: String, required: true },
  type: {
    type: String,
    enum: ['economique', 'SUV', 'luxe'],
    required: true,
  },
  pricePerDay: { type: Number, required: true },
  imageUrls: {
    type: [String],
    default: [],
    validate: {
      validator: (v: string[]) => v.length <= 5,
      message: 'Maximum 5 images allowed',
    },
  },
  fuel: {
    type: String,
    enum: ['essence', 'diesel', 'électrique', 'hybride'],
    required: true,
  },
  seats: { type: Number, required: true },
  transmission: {
    type: String,
    enum: ['auto', 'manuelle'],
    required: true,
  },
  year: { type: Number, required: true },
  matriculations: [
    {
      plateNumber: { type: String, required: true },
      status: {
        type: String,
        enum: ['available', 'rented', 'maintenance'],
        default: 'available',
      },
      unavailablePeriods: [
        {
          startDate: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
          endDate: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
          reservationId: { type: Schema.Types.ObjectId, ref: 'Reservation' },
        },
      ],
    },
  ],
  createdAt: { type: Date, default: Date.now },
});

export interface ReservationDocument extends Document {
  user: mongoose.Types.ObjectId;
  car: mongoose.Types.ObjectId;
  matriculation?: string;
  pickupLocation: string;
  dropoffLocation: string;
  pickupDate: Date;
  dropoffDate: Date;
  pickupTime: string;
  dropoffTime: string;
  flightNumber?: string | null;
  status: 'pending' | 'confirmed' | 'rejected' | 'cancelled' | 'paid' | 'completed';
  orderId?: string;
  paymentRef?: string;
  totalPrice: number;
  paymentPercentage: 0 | 30 | 100;
  amountPaid: number;
  createdAt: Date;
}

export const ReservationSchema = new Schema({
  user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  car: { type: Schema.Types.ObjectId, ref: 'Car', required: true },
  matriculation: { type: String },
  pickupLocation: { type: String, required: true },
  dropoffLocation: { type: String, required: true },
  pickupDate: { type: Date, required: true },
  dropoffDate: { type: Date, required: true },
  pickupTime: { type: String, required: true },
  dropoffTime: { type: String, required: true },
  flightNumber: { type: String, default: null },
  status: {
    type: String,
    enum: ['pending', 'confirmed', 'rejected', 'cancelled', 'paid', 'completed'],
    default: 'pending',
  },
  orderId: { type: String },
  paymentRef: { type: String },
  totalPrice: { type: Number, required: true },
  paymentPercentage: { type: Number, enum: [0, 30, 100], required: true, default: 0 },
  amountPaid: { type: Number, default: 0 },
  createdAt: { type: Date, default: Date.now },
});

export interface ProlongationRequestDocument extends Document {
  reservation: mongoose.Types.ObjectId;
  newDropoffDate: Date;
  status: 'pending' | 'waiting_for_payment' | 'accepted' | 'rejected';
  additionalDays: number;
  paymentStatus: 'unpaid' | 'paid';
  orderId?: string;
  paymentRef?: string;
  createdAt: Date;
}

export const ProlongationRequestSchema = new Schema({
  reservation: { type: Schema.Types.ObjectId, ref: 'Reservation', required: true },
  newDropoffDate: { type: Date, required: true },
  status: {
    type: String,
    enum: ['pending', 'waiting_for_payment', 'accepted', 'rejected'],
    default: 'pending',
  },
  additionalDays: { type: Number, default: 0 },
  paymentStatus: {
    type: String,
    enum: ['unpaid', 'paid'],
    default: 'unpaid',
  },
  orderId: { type: String },
  paymentRef: { type: String },
  createdAt: { type: Date, default: Date.now },
});

export interface AgencyDocument extends Document {
  name: string;
  address: string;
  isAirport: boolean;
}

export const AgencySchema = new Schema({
  name: { type: String, required: true },
  address: { type: String, required: true },
  isAirport: { type: Boolean, default: false },
});
