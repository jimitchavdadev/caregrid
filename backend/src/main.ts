import { initTelemetry, shutdownTelemetry } from './telemetry/otel';
initTelemetry();

import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import helmet from 'helmet';
import { AppModule } from './app.module';
import { GlobalHttpExceptionFilter } from './common/filters/http-exception.filter';
import { LoggingInterceptor } from './common/interceptors/logging.interceptor';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.setGlobalPrefix('api');
  app.use(helmet());
  app.enableCors({
    origin: process.env.CORS_ORIGIN?.split(',') ?? ['http://localhost:4101', 'http://127.0.0.1:4101'],
    credentials: true,
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );
  app.useGlobalFilters(new GlobalHttpExceptionFilter());
  app.useGlobalInterceptors(new LoggingInterceptor());

  const swaggerConfig = new DocumentBuilder()
    .setTitle('CareGrid Hospital Operations API')
    .setDescription('API for patient admissions, bed allocation, scheduling, rosters, billing hand-offs, and audit trails')
    .setVersion('1.0.0')
    .addBearerAuth()
    .build();
  const document = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup('api/docs', app, document);

  app.enableShutdownHooks();
  process.on('SIGTERM', () => {
    void shutdownTelemetry();
  });

  const port = Number(process.env.API_PORT ?? 8101);
  await app.listen(port);
  console.log(`CareGrid API listening on http://localhost:${port}/api (OpenAPI: /api/docs)`);
}

void bootstrap();
