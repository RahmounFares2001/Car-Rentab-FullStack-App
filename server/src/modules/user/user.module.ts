import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AdminSchema, UserSchema } from '../../schemas/schemas';
import { UserController } from './user.controller';
import { UserService } from './user.service';
import { UserUploadService } from '../../common/services/user-upload.service';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: 'User', schema: UserSchema },
      { name: 'Admin', schema: AdminSchema },
    ]),
  ],
  controllers: [UserController],
  providers: [UserService, UserUploadService],
  exports: [UserUploadService, MongooseModule],
})
export class UserModule {}
