import {
  Body,
  Controller,
  Get,
  Post,
  Query,
  Res,
  UploadedFiles,
  UseInterceptors,
} from '@nestjs/common';
import { FileFieldsInterceptor } from '@nestjs/platform-express';
import { Response } from 'express';
import { memoryStorage } from 'multer';
import { ClientReservationService } from './client-reservation.service';

@Controller('clientReservation')
export class ClientReservationController {
  constructor(private readonly service: ClientReservationService) {}

  @Post()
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
    @Body() body: any,
    @UploadedFiles() files: { identity?: Express.Multer.File[]; license?: Express.Multer.File[] },
  ) {
    return this.service.createClientReservation(body, files || {});
  }

  @Get('confirm')
  confirm(
    @Query('payment_ref') paymentRef: string,
    @Query('orderId') orderId: string,
    @Query('reservation_id') reservationId: string,
  ) {
    return this.service.confirmPayment(paymentRef, orderId, reservationId);
  }

  @Get('success-redirect')
  async successRedirect(@Query() query: any, @Res() res: Response) {
    const url = await this.service.handleSuccessRedirect(query).catch(
      () => `${process.env.ERROR_URL}?error=server_error`,
    );
    return res.redirect(url);
  }

  @Get('fail-redirect')
  async failRedirect(@Query() query: any, @Res() res: Response) {
    const url = await this.service.handleFailRedirect(query).catch(
      () => `${process.env.ERROR_URL}?error=server_error`,
    );
    return res.redirect(url);
  }
}
