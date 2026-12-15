import { IsEmail, IsOptional, IsString } from 'class-validator';

export class UserQueryDto {
  @IsOptional() @IsString() search?: string;
  @IsOptional() page?: number;
  @IsOptional() limit?: number;
}

export class CreateUserDto {
  @IsString() fullName: string;
  @IsEmail() email: string;
  @IsString() phone: string;
  @IsString() licenseIDNumber: string;
}

export class UpdateUserDto {
  @IsOptional() @IsString() fullName?: string;
  @IsOptional() @IsEmail() email?: string;
  @IsOptional() @IsString() phone?: string;
  @IsOptional() @IsString() licenseIDNumber?: string;
}
