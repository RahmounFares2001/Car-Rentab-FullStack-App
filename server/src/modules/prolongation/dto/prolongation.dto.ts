import { IsNotEmpty, IsNumber, IsOptional, IsString } from 'class-validator';

export class CreateProlongationDto {
  @IsString()
  @IsNotEmpty()
  reservation: string;

  @IsString()
  @IsNotEmpty()
  newDropoffDate: string;

  @IsNumber()
  totalPrice: number;

  @IsNumber()
  reduction: number;
}

export class UpdateProlongationDto {
  @IsString()
  @IsNotEmpty()
  status: 'accepted' | 'rejected';

  @IsOptional()
  @IsString()
  paymentMethod?: 'en_agence' | 'par_carte';

  @IsOptional()
  @IsString()
  newDropoffDate?: string;
}
