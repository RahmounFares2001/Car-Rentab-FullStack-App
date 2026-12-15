import { IsOptional, IsString } from 'class-validator';

export class CarQueryDto {
  @IsOptional()
  @IsString()
  type?: string;

  @IsOptional()
  @IsString()
  search?: string;

  @IsOptional()
  @IsString()
  status?: string;

  @IsOptional()
  page?: number;

  @IsOptional()
  limit?: number;
}

export class CreateCarDto {
  @IsString()
  brand: string;

  @IsString()
  model: string;

  @IsString()
  type: string;

  pricePerDay: number | string;

  @IsString()
  fuel: string;

  seats: number | string;

  @IsString()
  transmission: string;

  year: number | string;

  @IsString()
  matriculations: string;
}

export class UpdateCarDto {
  @IsOptional() @IsString() brand?: string;
  @IsOptional() @IsString() model?: string;
  @IsOptional() @IsString() type?: string;
  @IsOptional() pricePerDay?: number | string;
  @IsOptional() @IsString() fuel?: string;
  @IsOptional() seats?: number | string;
  @IsOptional() @IsString() transmission?: string;
  @IsOptional() year?: number | string;
  @IsOptional() @IsString() matriculations?: string;
  @IsOptional() @IsString() deletedImageUrls?: string;
}
