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
import { FilesInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import { AdminAuthGuard } from '../../common/guards/admin-auth.guard';
import { CarService } from './car.service';
import { CarQueryDto, CreateCarDto, UpdateCarDto } from './dto/car.dto';

@Controller('car')
export class CarController {
  constructor(private readonly carService: CarService) {}

  @Get()
  findAll(@Query() query: CarQueryDto): Promise<any> {
    return this.carService.findAll(query);
  }

  @Get('clientCars')
  findAllClient(@Query() query: CarQueryDto): Promise<any> {
    return this.carService.findAllClient(query);
  }

  @Get(':id')
  findById(@Param('id') id: string): Promise<any> {
    return this.carService.findById(id);
  }

  @Post()
  @UseGuards(AdminAuthGuard)
  @UseInterceptors(
    FilesInterceptor('images', 5, {
      storage: memoryStorage(),
      limits: { fileSize: 5 * 1024 * 1024 },
    }),
  )
  create(@Body() dto: CreateCarDto, @UploadedFiles() files: Express.Multer.File[]) {
    return this.carService.create(dto, files || []);
  }

  @Put(':id')
  @UseGuards(AdminAuthGuard)
  @UseInterceptors(
    FilesInterceptor('images', 5, {
      storage: memoryStorage(),
      limits: { fileSize: 5 * 1024 * 1024 },
    }),
  )
  update(
    @Param('id') id: string,
    @Body() dto: UpdateCarDto,
    @UploadedFiles() files: Express.Multer.File[],
  ) {
    return this.carService.update(id, dto, files || []);
  }

  @Delete(':id')
  @UseGuards(AdminAuthGuard)
  remove(@Param('id') id: string) {
    return this.carService.remove(id);
  }
}
