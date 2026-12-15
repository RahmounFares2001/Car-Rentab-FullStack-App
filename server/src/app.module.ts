import { Controller, Get, Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { ScheduleModule } from '@nestjs/schedule';
import { AuthModule } from './modules/auth/auth.module';
import { AgencyModule } from './modules/agency/agency.module';
import { CarModule } from './modules/car/car.module';
import { ClientReservationModule } from './modules/client-reservation/client-reservation.module';
import { ContactModule } from './modules/contact/contact.module';
import { CronModule } from './modules/cron/cron.module';
import { DashboardModule } from './modules/dashboard/dashboard.module';
import { ProlongationModule } from './modules/prolongation/prolongation.module';
import { ReservationModule } from './modules/reservation/reservation.module';
import { SecureDocsModule } from './modules/secure-docs/secure-docs.module';
import { UserModule } from './modules/user/user.module';

@Controller()
class HealthController {
  @Get()
  health() {
    return { status: 'ok', message: 'API is running' };
  }
}

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    MongooseModule.forRoot(process.env.MONGODB_URI),
    ScheduleModule.forRoot(),
    AuthModule,
    UserModule,
    CarModule,
    AgencyModule,
    DashboardModule,
    ReservationModule,
    ClientReservationModule,
    ProlongationModule,
    SecureDocsModule,
    ContactModule,
    CronModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
