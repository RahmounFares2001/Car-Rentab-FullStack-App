import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { AgencyDocument } from '../../schemas/schemas';
import { CreateAgencyDto, UpdateAgencyDto } from './dto/agency.dto';

@Injectable()
export class AgencyService {
  constructor(@InjectModel('Agency') private readonly agencyModel: Model<AgencyDocument>) {}

  async findAll() {
    const agencies = await this.agencyModel.find().sort({ name: 1 });
    return { success: true, data: agencies };
  }

  async findById(id: string) {
    const agency = await this.agencyModel.findById(id);
    if (!agency) throw new NotFoundException('Agency not found');
    return { success: true, data: agency };
  }

  async create(dto: CreateAgencyDto) {
    const created = await this.agencyModel.create(dto);
    return { success: true, data: created };
  }

  async update(id: string, dto: UpdateAgencyDto) {
    const updated = await this.agencyModel.findByIdAndUpdate(id, dto, { new: true });
    if (!updated) throw new NotFoundException('Agency not found');
    return { success: true, data: updated };
  }

  async remove(id: string) {
    const deleted = await this.agencyModel.findByIdAndDelete(id);
    if (!deleted) throw new NotFoundException('Agency not found');
    return { success: true, message: 'Agency deleted successfully' };
  }
}
