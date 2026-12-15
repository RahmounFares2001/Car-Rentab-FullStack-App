import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
  Query,
  Res,
  UseGuards,
} from '@nestjs/common';
import { Response } from 'express';
import { AdminAuthGuard } from '../../common/guards/admin-auth.guard';
import { ProlongationService } from './prolongation.service';
import { CreateProlongationDto, UpdateProlongationDto } from './dto/prolongation.dto';

@Controller('prolongation')
export class ProlongationController {
  constructor(private readonly service: ProlongationService) {}

  @Get('confirmation')
  confirm(
    @Query('payment_ref') paymentRef: string,
    @Query('orderId') orderId: string,
    @Query('prolongation_id') prolongationId: string,
  ) {
    return this.service.confirmProlongation(paymentRef, orderId, prolongationId);
  }

  @Get('success-redirect')
  async successRedirect(@Query() query: any, @Res() res: Response) {
    const url = await this.service.handleSuccessRedirect(query).catch(
      () => `${process.env.ERROR_URL}?error=server_error`,
    );
    return res.redirect(url);
  }

  @Post()
  create(@Body() dto: CreateProlongationDto) {
    return this.service.create(dto);
  }

  @Get()
  @UseGuards(AdminAuthGuard)
  findAll(@Query() query: any) {
    return this.service.findAll(query);
  }

  @Get(':id')
  @UseGuards(AdminAuthGuard)
  findById(@Param('id') id: string, @Query('licenseIDNumber') licenseIDNumber?: string) {
    return this.service.findById(id, licenseIDNumber);
  }

  @Put(':id')
  @UseGuards(AdminAuthGuard)
  updateStatus(@Param('id') id: string, @Body() dto: UpdateProlongationDto) {
    return this.service.updateStatus(id, dto);
  }

  @Delete(':id')
  @UseGuards(AdminAuthGuard)
  remove(@Param('id') id: string) {
    return this.service.remove(id);
  }
}
