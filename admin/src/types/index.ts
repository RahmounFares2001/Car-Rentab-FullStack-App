export interface User {
  _id: string;
  fullName: string;
  email: string;
  phone: string;
  identityDocUrl?: string;
  licenseUrl?: string;
  licenseIDNumber?: string;
  createdAt: string;
}

export interface Admin {
  _id: string;
  email: string;
  password: string;
  createdAt: string;
  resetPasswordToken?: string;
  resetPasswordExpires?: string;
}

export interface Car {
  _id: string;
  brand: string;
  model: string;
  type: 'economique' | 'SUV' | 'luxe';
  pricePerDay: number;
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
      reservationId: string;
    }[];
  }[];
  imageUrls?: string[];
  createdAt: string;
}

export interface Reservation {
  _id: string;
  user: string | User;
  car?: Car | string;
  matriculation?: string;
  pickupLocation: string;
  dropoffLocation: string;
  pickupDate: string;
  dropoffDate: string;
  pickupTime: string;
  dropoffTime: string;
  flightNumber?: string;
  status: 'pending' | 'confirmed' | 'rejected' | 'cancelled' | 'paid' | 'completed';
  paymentRef?: string;
  totalPrice: number;
  paymentPercentage: 0 | 30 | 100;
  amountPaid: number;
  createdAt: string;
}

export interface Prolongation {
  _id: string;
  reservation: string | Reservation;
  additionalDays: number;
  newDropoffDate: string;
  status: 'pending' | 'waiting_for_payment' | 'accepted' | 'rejected';
  paymentStatus: 'unpaid' | 'paid';
  orderId: string;
  paymentRef: string;
  createdAt: string;
}

export interface Agency {
  _id: string;
  name: string;
  address: string;
  isAirport: boolean;
}