import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
  Query,
  UploadedFiles,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileFieldsInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import { AdminAuthGuard } from '../../common/guards/admin-auth.guard';
import { UserService } from './user.service';
import { CreateUserDto, UpdateUserDto, UserQueryDto } from './dto/user.dto';

@Controller('user')
export class UserController {
  constructor(private readonly userService: UserService) {}

  @Get()
  @UseGuards(AdminAuthGuard)
  findAll(@Query() query: UserQueryDto) {
    return this.userService.findAll(query);
  }

  @Get('license')
  findByLicense(@Query('licenseIDNumber') licenseIDNumber: string) {
    return this.userService.findByLicenseId(licenseIDNumber);
  }

  @Get(':id')
  findById(@Param('id') id: string) {
    return this.userService.findById(id);
  }

  @Post()
  @UseInterceptors(
    FileFieldsInterceptor(
      [
        { name: 'identity', maxCount: 1 },
        { name: 'license', maxCount: 1 },
      ],
      {
        storage: memoryStorage(),
        limits: { fileSize: 2 * 1024 * 1024 },
      },
    ),
  )
  create(
    @Body() dto: CreateUserDto,
    @UploadedFiles() files: { identity?: Express.Multer.File[]; license?: Express.Multer.File[] },
  ) {
    return this.userService.create(dto, files);
  }

  @Put(':id')
  update(@Param('id') id: string, @Body() dto: UpdateUserDto) {
    return this.userService.update(id, dto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.userService.remove(id);
  }
}
