import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import Redis from 'ioredis';
import { PrismaService } from '../prisma/prisma.service';

@ApiTags('health')
@Controller('health')
export class HealthController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  async check() {
    let db = 'down';
    let redis = 'down';
    try {
      await this.prisma.$queryRaw`SELECT 1`;
      db = 'up';
    } catch {
      db = 'down';
    }

    const client = new Redis({
      host: process.env.REDIS_HOST ?? 'localhost',
      port: Number(process.env.REDIS_PORT_CLIENT ?? 6381),
      connectTimeout: 1500,
      maxRetriesPerRequest: 1,
      lazyConnect: true,
    });
    try {
      await client.connect();
      const pong = await client.ping();
      redis = pong === 'PONG' ? 'up' : 'down';
    } catch {
      redis = 'down';
    } finally {
      client.disconnect();
    }

    const payload = {
      status: db === 'up' && redis === 'up' ? 'ok' : 'degraded',
      service: 'caregrid-api',
      dependencies: { postgres: db, redis },
      timestamp: new Date().toISOString(),
    };
    if (db !== 'up') {
      throw new ServiceUnavailableException(payload);
    }
    return payload;
  }
}
