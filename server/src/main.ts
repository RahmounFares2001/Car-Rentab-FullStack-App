import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import cookieParser from 'cookie-parser';
import { rateLimit } from 'express-rate-limit';
import { join } from 'path';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);

  app.set('trust proxy', 1);
  app.use(cookieParser());

  app.enableCors({
    origin: [process.env.DOMAIN, process.env.DOMAIN2].filter(Boolean),
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  });

  app.use(
    rateLimit({
      windowMs: 15 * 60 * 1000,
      max: 15000,
      standardHeaders: true,
      legacyHeaders: false,
      message: { error: 'Too many requests, please try again later.' },
    }),
  );

  app.useStaticAssets(join(process.cwd(), 'public'), { prefix: '/public' });
  app.setGlobalPrefix('api');

  app.useGlobalPipes(
    new ValidationPipe({
      transform: true,
      whitelist: false,
    }),
  );

  const port = process.env.PORT || 5000;
  const server = await app.listen(port);
  server.timeout = 300000;
  server.keepAliveTimeout = 120000;
  server.headersTimeout = 121000;
  console.log(`Server running on port ${port}`);
}

bootstrap();
