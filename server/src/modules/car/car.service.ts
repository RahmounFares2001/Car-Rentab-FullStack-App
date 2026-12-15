import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import mongoose, { Model } from 'mongoose';
import { join } from 'path';
import * as fs from 'fs';
import { CarDocument } from '../../schemas/schemas';
import { CarQueryDto, CreateCarDto, UpdateCarDto } from './dto/car.dto';

const VALID_MIMES = new Set(['image/jpeg', 'image/jpg', 'image/png']);

@Injectable()
export class CarService {
  constructor(@InjectModel('Car') private readonly carModel: Model<CarDocument>) {}

  async findAll(query: CarQueryDto): Promise<any> {
    const { type, search = '', status, page = 1, limit = 40 } = query;
    const filters: any = {};
    if (type) filters.type = type;
    if (search) {
      filters.$or = [
        { brand: { $regex: search, $options: 'i' } },
        { model: { $regex: search, $options: 'i' } },
      ];
    }

    const cars = await this.carModel.find(filters).sort({ createdAt: -1 }).lean();

    let filtered = cars;
    if (status && status !== 'all') {
      filtered = cars.filter((car: any) => {
        const hasAvailable = car.matriculations.some((m: any) => m.status === 'available');
        const hasRented = car.matriculations.some((m: any) => m.status === 'rented');
        const hasMaintenance = car.matriculations.some((m: any) => m.status === 'maintenance');

        let computedStatus = 'unavailable';
        if (hasAvailable) computedStatus = 'available';
        else if (hasRented) computedStatus = 'rented';
        else if (hasMaintenance) computedStatus = 'maintenance';

        return computedStatus === status;
      });
    }

    const total = filtered.length;
    const limitNum = Number(limit);
    const pageNum = Number(page);
    const startIndex = (pageNum - 1) * limitNum;
    const paginatedCars = filtered.slice(startIndex, startIndex + limitNum);

    return {
      success: true,
      data: paginatedCars,
      total,
      currentPage: pageNum,
      totalPages: Math.ceil(total / limitNum),
    };
  }

  async findAllClient(query: CarQueryDto): Promise<any> {
    const { type, search = '', page = 1, limit = 16 } = query;
    const filters: any = { 'matriculations.status': 'available' };
    if (type && type !== 'all') filters.type = type;
    if (search) {
      filters.$or = [
        { brand: { $regex: search, $options: 'i' } },
        { model: { $regex: search, $options: 'i' } },
      ];
    }

    const pageNum = Number(page);
    const limitNum = Number(limit);

    const [cars, total] = await Promise.all([
      this.carModel
        .find(filters)
        .sort({ createdAt: -1 })
        .skip((pageNum - 1) * limitNum)
        .limit(limitNum)
        .lean(),
      this.carModel.countDocuments(filters),
    ]);

    return {
      success: true,
      data: cars,
      total,
      currentPage: pageNum,
      totalPages: Math.ceil(total / limitNum),
    };
  }

  async findById(id: string): Promise<any> {
    const car = await this.carModel.findById(id).lean();
    if (!car) throw new NotFoundException('Car not found');
    return { success: true, data: car };
  }

  async create(dto: CreateCarDto, files: Express.Multer.File[]) {
    const parsedMatriculations = this.parseMatriculations(dto.matriculations);
    const carId = new mongoose.Types.ObjectId().toString();
    const imageUrls = this.saveCarImages(carId, files, 0);

    const car = new this.carModel({
      _id: carId,
      brand: dto.brand,
      model: dto.model,
      type: dto.type,
      pricePerDay: Number(dto.pricePerDay),
      fuel: dto.fuel,
      seats: Number(dto.seats),
      transmission: dto.transmission,
      year: Number(dto.year),
      matriculations: parsedMatriculations,
      imageUrls,
    });

    await car.save();
    return { success: true, data: car };
  }

  async update(id: string, dto: UpdateCarDto, files: Express.Multer.File[]) {
    const existingCar = await this.carModel.findById(id);
    if (!existingCar) throw new NotFoundException('Car not found');

    if (dto.brand) existingCar.brand = dto.brand;
    if (dto.model) existingCar.set('model', dto.model);
    if (dto.type) existingCar.type = dto.type as any;
    if (dto.pricePerDay) existingCar.pricePerDay = Number(dto.pricePerDay);
    if (dto.fuel) existingCar.fuel = dto.fuel as any;
    if (dto.seats) existingCar.seats = Number(dto.seats);
    if (dto.transmission) existingCar.transmission = dto.transmission as any;
    if (dto.year) existingCar.year = Number(dto.year);
    if (dto.matriculations) {
      existingCar.matriculations = this.parseMatriculations(dto.matriculations);
    }

    let imageUrls = existingCar.imageUrls || [];

    if (dto.deletedImageUrls) {
      const parsedDeleted: string[] = JSON.parse(dto.deletedImageUrls);
      if (Array.isArray(parsedDeleted)) {
        for (const url of parsedDeleted) {
          const filePath = join(process.cwd(), 'public', url);
          if (fs.existsSync(filePath)) {
            fs.unlinkSync(filePath);
          }
        }
        imageUrls = imageUrls.filter((u) => !parsedDeleted.includes(u));
      }
    }

    if (files && files.length > 0) {
      if (imageUrls.length + files.length > 5) {
        throw new BadRequestException('Maximum 5 images allowed');
      }
      let highestNum = 0;
      imageUrls.forEach((url) => {
        const match = url.match(/img(\d+)\./);
        if (match) highestNum = Math.max(highestNum, parseInt(match[1], 10));
      });
      const newUrls = this.saveCarImages(id, files, highestNum);
      imageUrls = [...imageUrls, ...newUrls];
    }

    existingCar.imageUrls = imageUrls;
    await existingCar.save();
    return { success: true, data: existingCar };
  }

  async remove(id: string) {
    const car = await this.carModel.findByIdAndDelete(id);
    if (!car) throw new NotFoundException('Car not found');
    const dir = join(process.cwd(), 'public/cars', id);
    if (fs.existsSync(dir)) {
      fs.rmSync(dir, { recursive: true, force: true });
    }
    return { success: true, message: 'Car deleted successfully' };
  }

  private parseMatriculations(raw: string) {
    let parsed: any;
    try {
      parsed = JSON.parse(raw);
    } catch {
      throw new BadRequestException('Invalid matriculations format');
    }
    if (!Array.isArray(parsed)) {
      throw new BadRequestException('Matriculations must be an array');
    }
    for (const mat of parsed) {
      if (!mat.plateNumber || !mat.status) {
        throw new BadRequestException('Each matriculation must have a plateNumber and status');
      }
      if (!['available', 'rented', 'maintenance'].includes(mat.status)) {
        throw new BadRequestException('Invalid status in matriculations');
      }
      mat.unavailablePeriods = mat.unavailablePeriods || [];
    }
    return parsed;
  }

  private saveCarImages(carId: string, files: Express.Multer.File[], startOffset: number): string[] {
    if (!files || files.length === 0) return [];
    const uploadDir = join(process.cwd(), 'public/cars', carId);
    fs.mkdirSync(uploadDir, { recursive: true });

    const urls: string[] = [];
    files.forEach((file, idx) => {
      if (!VALID_MIMES.has(file.mimetype)) {
        throw new BadRequestException('Invalid image file type');
      }
      const ext = file.originalname.split('.').pop()?.toLowerCase() || 'jpg';
      const filename = `img${startOffset + idx + 1}.${ext}`;
      fs.writeFileSync(join(uploadDir, filename), file.buffer);
      urls.push(`/cars/${carId}/${filename}`);
    });
    return urls;
  }
}
