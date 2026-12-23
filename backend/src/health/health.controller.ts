import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import type { HealthResponse } from '@socialone/contracts';
import { PrismaService } from '../infrastructure/database/prisma.service.js';

@Controller('health')
export class HealthController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  getHealth(): HealthResponse {
    return { status: 'ok', service: 'socialone-api', timestamp: new Date().toISOString() };
  }

  @Get('database')
  async getDatabaseHealth(): Promise<HealthResponse> {
    if (!(await this.prisma.isHealthy())) {
      throw new ServiceUnavailableException('Database unavailable');
    }
    return { status: 'ok', service: 'socialone-api', timestamp: new Date().toISOString() };
  }
}
