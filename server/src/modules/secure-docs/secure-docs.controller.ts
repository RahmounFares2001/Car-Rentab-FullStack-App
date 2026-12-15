import {
  BadRequestException,
  Controller,
  ForbiddenException,
  Get,
  NotFoundException,
  Param,
  Res,
  UseGuards,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Response } from 'express';
import * as path from 'path';
import * as fs from 'fs';
import { AdminAuthGuard } from '../../common/guards/admin-auth.guard';
import { UserDocument } from '../../schemas/schemas';

@Controller('secure-docs')
export class SecureDocsController {
  constructor(@InjectModel('User') private readonly userModel: Model<UserDocument>) {}

  @Get('users/:id/:filename')
  @UseGuards(AdminAuthGuard)
  async getUserDoc(
    @Param('id') id: string,
    @Param('filename') filename: string,
    @Res() res: Response,
  ) {
    const basePath = path.join(process.cwd(), 'var/secure_docs');
    const filePath = path.join(basePath, 'users', id, filename);

    if (!filePath.startsWith(basePath)) {
      throw new BadRequestException('Invalid file path');
    }

    if (!fs.existsSync(filePath)) {
      throw new NotFoundException('File not found');
    }

    try {
      fs.accessSync(filePath, fs.constants.R_OK);
    } catch {
      throw new ForbiddenException('File not readable');
    }

    const user = await this.userModel.findById(id);
    if (!user) throw new NotFoundException('User not found');

    const expectedPath = `/users/${id}/${filename}`;
    if (user.identityDocUrl !== expectedPath && user.licenseUrl !== expectedPath) {
      throw new ForbiddenException('File not associated with user');
    }

    const ext = path.extname(filename).toLowerCase();
    const contentType =
      { '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png' }[ext] ||
      'application/octet-stream';

    res.setHeader('Content-Type', contentType);
    res.setHeader('Content-Disposition', `inline; filename="${filename}"`);
    fs.createReadStream(filePath).pipe(res);
  }
}
