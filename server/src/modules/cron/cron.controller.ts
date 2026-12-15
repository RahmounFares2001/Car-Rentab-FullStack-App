import { Controller, Get } from '@nestjs/common';
import { CronService } from './cron.service';

@Controller('cron')
export class CronController {
  constructor(private readonly cronService: CronService) {}

  @Get('run-daily-job')
  runDailyJob() {
    return this.cronService.checkAndUpdateReservations();
  }
}
