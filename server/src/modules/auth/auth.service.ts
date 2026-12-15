import {
  BadRequestException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import * as bcrypt from 'bcrypt';
import * as jwt from 'jsonwebtoken';
import * as crypto from 'crypto';
import { AdminDocument } from '../../schemas/schemas';
import { MailerService } from '../../common/services/mailer.service';
import { LoginDto, ResetPasswordDto } from './dto/auth.dto';

const DUMMY_HASH = '$2b$10$C6UzMDM.H6dfI/f/IKcEeO0ceGJYzYGZq0GLXY4YZq0lF5N3qZ1qK';

@Injectable()
export class AuthService {
  constructor(
    @InjectModel('Admin') private readonly adminModel: Model<AdminDocument>,
    private readonly mailerService: MailerService,
  ) {}

  async initAdmin() {
    try {
      const existingAdmin = await this.adminModel.findOne({});
      if (!existingAdmin && process.env.ADMIN_EMAIL && process.env.ADMIN_PASSWORD) {
        const hashedPassword = await bcrypt.hash(process.env.ADMIN_PASSWORD, 10);
        await this.adminModel.create({
          email: process.env.ADMIN_EMAIL,
          password: hashedPassword,
        });
      }
    } catch (err) {
      console.error('Error creating initial admin:', err);
    }
  }

  async login(dto: LoginDto) {
    const cleanEmail = dto.email.trim().toLowerCase();
    const admin = await this.adminModel.findOne({ email: cleanEmail }).select('+password');
    const isMatch = await bcrypt.compare(dto.password, admin ? admin.password : DUMMY_HASH);

    if (!admin || !isMatch || admin.isActive === false) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const secret = process.env.JWT_SECRET;
    if (!secret) {
      throw new Error('JWT_SECRET is not defined in environment variables');
    }

    const token = jwt.sign(
      {
        id: admin._id,
        email: admin.email,
        tokenVersion: admin.tokenVersion || 0,
      },
      secret,
      { expiresIn: '1h', algorithm: 'HS256' },
    );

    return { token };
  }

  async logout(admin: AdminDocument) {
    if (admin) {
      admin.tokenVersion += 1;
      await admin.save();
    }
    return { message: 'Logout successful' };
  }

  async sendResetEmail(email: string) {
    const cleanEmail = email.trim().toLowerCase();
    const admin = await this.adminModel.findOne({ email: cleanEmail });

    const generic = {
      message: 'If an account with that email exists, a reset link has been sent.',
    };

    if (!admin || admin.isActive === false) {
      return generic;
    }

    const resetToken = crypto.randomBytes(32).toString('hex');
    const hashedToken = crypto.createHash('sha256').update(resetToken).digest('hex');

    admin.resetPasswordToken = hashedToken;
    admin.resetPasswordExpires = new Date(Date.now() + 15 * 60 * 1000);
    await admin.save();

    const resetLink = `${process.env.DOMAIN}/resetPassword?token=${resetToken}`;
    try {
      await this.mailerService.sendResetPasswordEmail({ email: admin.email, resetLink });
    } catch (err) {
      console.error('Reset email send failed:', err);
      admin.resetPasswordToken = undefined;
      admin.resetPasswordExpires = undefined;
      await admin.save();
    }

    return generic;
  }

  async resetPassword(dto: ResetPasswordDto) {
    if (!/^[a-f0-9]{64}$/.test(dto.token)) {
      throw new BadRequestException('Invalid or expired token');
    }

    const hashedPassword = await bcrypt.hash(dto.newPassword, 10);
    const hashedToken = crypto.createHash('sha256').update(dto.token).digest('hex');

    const admin = await this.adminModel.findOneAndUpdate(
      {
        resetPasswordToken: hashedToken,
        resetPasswordExpires: { $gt: new Date() },
        isActive: { $ne: false },
      },
      {
        $set: { password: hashedPassword },
        $inc: { tokenVersion: 1 },
        $unset: { resetPasswordToken: 1, resetPasswordExpires: 1 },
      },
      { new: true },
    );

    if (!admin) {
      throw new BadRequestException('Invalid or expired token');
    }

    return { message: 'Password updated successfully' };
  }
}
