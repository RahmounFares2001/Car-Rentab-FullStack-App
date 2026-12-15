import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AdminSchema, CarSchema } from '../../schemas/schemas';
import { CarController } from './car.controller';
import { CarService } from './car.service';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: 'Car', schema: CarSchema },
      { name: 'Admin', schema: AdminSchema },
    ]),
  ],
  controllers: [CarController],
  providers: [CarService],
  exports: [MongooseModule],
})
export class CarModule {}
