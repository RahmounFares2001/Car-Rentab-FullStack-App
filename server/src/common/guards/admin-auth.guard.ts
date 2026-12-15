import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import * as jwt from 'jsonwebtoken';
import { AdminDocument } from '../../schemas/schemas';

@Injectable()
export class AdminAuthGuard implements CanActivate {
  constructor(
    @InjectModel('Admin') private readonly adminModel: Model<AdminDocument>,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest();
    const res = context.switchToHttp().getResponse();
    const token = req.cookies?.admin_token;

    if (!token) {
      throw new UnauthorizedException('Not authenticated');
    }

    const secret = process.env.JWT_SECRET;
    if (!secret) {
      throw new Error('JWT_SECRET is not defined in environment variables');
    }

    let decoded: any;
    try {
      decoded = jwt.verify(token, secret, { algorithms: ['HS256'] });
    } catch {
      this.clearTokenCookie(res);
      throw new UnauthorizedException('Invalid or expired session');
    }

    const admin = await this.adminModel.findById(decoded.id);
    if (!admin || admin.isActive === false) {
      this.clearTokenCookie(res);
      throw new UnauthorizedException('Invalid or expired session');
    }

    if ((admin.tokenVersion || 0) !== (decoded.tokenVersion || 0)) {
      this.clearTokenCookie(res);
      throw new UnauthorizedException('Session has been invalidated, please log in again');
    }

    req.admin = admin;
    return true;
  }

  private clearTokenCookie(res: any) {
    res.clearCookie('admin_token', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
    });
  }
}
