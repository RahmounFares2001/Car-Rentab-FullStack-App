import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AdminSchema, UserSchema } from '../../schemas/schemas';
import { SecureDocsController } from './secure-docs.controller';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: 'User', schema: UserSchema },
      { name: 'Admin', schema: AdminSchema },
    ]),
  ],
  controllers: [SecureDocsController],
})
export class SecureDocsModule {}
