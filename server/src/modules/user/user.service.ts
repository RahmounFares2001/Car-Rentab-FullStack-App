import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { join } from 'path';
import * as fs from 'fs/promises';
import { UserDocument } from '../../schemas/schemas';
import { UserUploadService } from '../../common/services/user-upload.service';
import { CreateUserDto, UpdateUserDto, UserQueryDto } from './dto/user.dto';

@Injectable()
export class UserService {
  constructor(
    @InjectModel('User') private readonly userModel: Model<UserDocument>,
    private readonly userUploadService: UserUploadService,
  ) {}

  async findAll(query: UserQueryDto) {
    const { search, page = 1, limit = 22 } = query;
    const filter = search ? { fullName: { $regex: search, $options: 'i' } } : {};
    const pageNum = Number(page);
    const limitNum = Number(limit);

    const [users, total] = await Promise.all([
      this.userModel
        .find(filter)
        .sort({ createdAt: -1 })
        .skip((pageNum - 1) * limitNum)
        .limit(limitNum)
        .lean(),
      this.userModel.countDocuments(filter),
    ]);

    return {
      success: true,
      data: users,
      total,
      currentPage: pageNum,
      totalPages: Math.ceil(total / limitNum),
    };
  }

  async findByLicenseId(licenseIDNumber: string) {
    const user = await this.userModel.findOne({ licenseIDNumber });
    if (!user) throw new NotFoundException('User not found');
    return { success: true, data: user };
  }

  async findById(id: string) {
    const user = await this.userModel.findById(id);
    if (!user) throw new NotFoundException('User not found');
    return { success: true, data: user };
  }

  async create(
    dto: CreateUserDto,
    files: { identity?: Express.Multer.File[]; license?: Express.Multer.File[] },
  ) {
    const user = await this.userUploadService.createUserWithDocs(dto, files);
    return { success: true, data: user };
  }

  async update(id: string, dto: UpdateUserDto) {
    const updated = await this.userModel.findByIdAndUpdate(id, dto, { new: true });
    if (!updated) throw new NotFoundException('User not found');
    return { success: true, data: updated };
  }

  async remove(id: string) {
    const deleted = await this.userModel.findByIdAndDelete(id);
    if (!deleted) throw new NotFoundException('User not found');
    const dir = join(process.cwd(), 'var/secure_docs/users', id);
    await fs.rm(dir, { recursive: true, force: true }).catch(() => {});
    return { success: true, message: 'User deleted successfully' };
  }
}
