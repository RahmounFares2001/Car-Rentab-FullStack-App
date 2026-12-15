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
  status: 'available' | 'rented' | 'maintenance';
  pricePerDay: number;
  fuel: 'essence' | 'diesel' | 'électrique' | 'hybride';
  seats: number;
  transmission: 'auto' | 'manuelle';
  year: number;
  quantity: number;
  matriculations: {
    plateNumber: string;
    status: 'available' | 'rented' | 'maintenance';
    unavailablePeriods: {
      startDate: string;
      endDate: string;
      reservationId: string;
    }[];
  }[];  imageUrls?: string[];
  createdAt: string;
  totalMatriculations?: number;
}

export interface Reservation {
  _id: string;
  user: string | User;
  car: Car;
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
  newDropoffDate: string;
  status: 'pending' | 'accepted' | 'rejected';
  paymentStatus: 'unpaid' | 'paid';
  createdAt: string;
}

export interface Agency {
  _id: string;
  name: string;
  address: string;
  isAirport: boolean;
}

export interface ReservationData {
  user: {
    id: string;
    fullName: string;
    email: string;
    phone: string;
    isNewClient?: boolean;
    licenseIDNumber?: string;
  };
  carId: string;
  matriculation: string;
  pickupLocation: string;
  dropoffLocation: string;
  pickupDate: string;
  dropoffDate: string;
  pickupTime: string;
  dropoffTime: string;
  flightNumber?: string;
  paymentPercentage: 30 | 100;
  currency: string;
}