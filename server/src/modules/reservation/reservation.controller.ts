import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
  Query,
  UploadedFiles,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileFieldsInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import { AdminAuthGuard } from '../../common/guards/admin-auth.guard';
import { ReservationService } from './reservation.service';
import {
  CreateAdminReservationDto,
  ReservationQueryDto,
  UpdateReservationDto,
} from './dto/reservation.dto';

@Controller('reservation')
export class ReservationController {
  constructor(private readonly reservationService: ReservationService) {}

  @Get()
  @UseGuards(AdminAuthGuard)
  findAll(@Query() query: ReservationQueryDto) {
    return this.reservationService.findAll(query);
  }

  @Get('license/:licenseIDNumber')
  findActiveByLicense(@Param('licenseIDNumber') licenseIDNumber: string) {
    return this.reservationService.findActiveByLicenseId(licenseIDNumber);
  }

  @Get(':id')
  @UseGuards(AdminAuthGuard)
  findById(@Param('id') id: string) {
    return this.reservationService.findById(id);
  }

  @Post()
  @UseGuards(AdminAuthGuard)
  @UseInterceptors(
    FileFieldsInterceptor(
      [
        { name: 'identity', maxCount: 1 },
        { name: 'license', maxCount: 1 },
      ],
      {
        storage: memoryStorage(),
        limits: { fileSize: 2 * 1024 * 1024 },
      },
    ),
  )
  create(
    @Body() dto: CreateAdminReservationDto,
    @UploadedFiles() files: { identity?: Express.Multer.File[]; license?: Express.Multer.File[] },
  ) {
    return this.reservationService.create(dto, files || {});
  }

  @Put(':id')
  @UseGuards(AdminAuthGuard)
  update(@Param('id') id: string, @Body() dto: UpdateReservationDto) {
    return this.reservationService.update(id, dto);
  }

  @Put(':id/status')
  @UseGuards(AdminAuthGuard)
  updateStatus(@Param('id') id: string, @Body() dto: UpdateReservationDto) {
    return this.reservationService.update(id, dto);
  }

  @Delete(':id')
  @UseGuards(AdminAuthGuard)
  remove(@Param('id') id: string) {
    return this.reservationService.remove(id);
  }
}
