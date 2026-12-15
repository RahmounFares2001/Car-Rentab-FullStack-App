import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { ClientSession, Model } from 'mongoose';
import { join } from 'path';
import * as fs from 'fs/promises';
import { existsSync, mkdirSync } from 'fs';
import { UserDocument } from '../../schemas/schemas';

@Injectable()
export class UserUploadService {
  constructor(@InjectModel('User') private readonly userModel: Model<UserDocument>) {}

  async createUserWithDocs(
    userData: { fullName: string; email: string; phone: string; licenseIDNumber: string },
    files: { identity?: Express.Multer.File[]; license?: Express.Multer.File[] },
    session?: ClientSession,
  ): Promise<UserDocument> {
    if (!userData.fullName || !userData.email || !userData.phone || !userData.licenseIDNumber) {
      throw new Error('All user fields (fullName, email, phone, licenseIDNumber) must be provided');
    }

    if (!files?.identity?.[0] || !files?.license?.[0]) {
      throw new Error('Identity and license documents are required');
    }

    const user = new this.userModel({
      fullName: userData.fullName.trim(),
      email: userData.email.trim(),
      phone: userData.phone.trim(),
      licenseIDNumber: userData.licenseIDNumber.trim(),
    });

    await user.save({ session });

    const userDir = join(process.cwd(), 'var/secure_docs/users', user._id.toString());
    try {
      if (!existsSync(userDir)) {
        mkdirSync(userDir, { recursive: true });
      }

      const identityFile = files.identity[0];
      const identityExt = identityFile.originalname.split('.').pop()?.toLowerCase() || 'jpg';
      const identityFilename = `identity.${identityExt}`;
      const identityPath = join(userDir, identityFilename);
      await this.saveMulterFile(identityFile, identityPath);

      const licenseFile = files.license[0];
      const licenseExt = licenseFile.originalname.split('.').pop()?.toLowerCase() || 'jpg';
      const licenseFilename = `license.${licenseExt}`;
      const licensePath = join(userDir, licenseFilename);
      await this.saveMulterFile(licenseFile, licensePath);

      user.identityDocUrl = `/users/${user._id}/${identityFilename}`;
      user.licenseUrl = `/users/${user._id}/${licenseFilename}`;
      await user.save({ session });

      return user;
    } catch (error) {
      await fs.rm(userDir, { recursive: true, force: true }).catch(() => {});
      throw error;
    }
  }

  private async saveMulterFile(file: Express.Multer.File, destPath: string) {
    if (file.path) {
      await fs.rename(file.path, destPath);
    } else if (file.buffer) {
      await fs.writeFile(destPath, file.buffer);
    } else {
      throw new Error('Uploaded file has neither path nor buffer');
    }
  }
}
