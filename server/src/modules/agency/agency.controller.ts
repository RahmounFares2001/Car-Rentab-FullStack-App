import { Body, Controller, Delete, Get, Param, Post, Put } from '@nestjs/common';
import { AgencyService } from './agency.service';
import { CreateAgencyDto, UpdateAgencyDto } from './dto/agency.dto';

@Controller('agency')
export class AgencyController {
  constructor(private readonly agencyService: AgencyService) {}

  @Get()
  findAll() {
    return this.agencyService.findAll();
  }

  @Get(':id')
  findById(@Param('id') id: string) {
    return this.agencyService.findById(id);
  }

  @Post()
  create(@Body() dto: CreateAgencyDto) {
    return this.agencyService.create(dto);
  }

  @Put(':id')
  update(@Param('id') id: string, @Body() dto: UpdateAgencyDto) {
    return this.agencyService.update(id, dto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.agencyService.remove(id);
  }
}
