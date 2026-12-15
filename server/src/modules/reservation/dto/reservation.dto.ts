import { IsOptional, IsString } from 'class-validator';

export class ReservationQueryDto {
  @IsOptional() page?: number;
  @IsOptional() limit?: number;
  @IsOptional() @IsString() search?: string;
  @IsOptional() @IsString() status?: string;
}

export class CreateAdminReservationDto {
  user: any;
  car: string;
  matriculation: string;
  pickupLocation: string;
  dropoffLocation: string;
  pickupDate: string;
  dropoffDate: string;
  pickupTime: string;
  dropoffTime: string;
  status?: string;
  paymentPercentage?: number | string;
  totalPrice: number | string;
  amountPaid?: number | string;
  flightNumber?: string;
  isNewClient?: string | boolean;
}

export class UpdateReservationDto {
  @IsOptional() user?: any;
  @IsOptional() car?: any;
  @IsOptional() matriculation?: string;
  @IsOptional() pickupLocation?: string;
  @IsOptional() dropoffLocation?: string;
  @IsOptional() pickupDate?: string;
  @IsOptional() dropoffDate?: string;
  @IsOptional() pickupTime?: string;
  @IsOptional() dropoffTime?: string;
  @IsOptional() status?: string;
  @IsOptional() paymentPercentage?: number;
  @IsOptional() totalPrice?: number;
  @IsOptional() amountPaid?: number;
  @IsOptional() flightNumber?: string;
}
