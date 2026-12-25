import { ConfigModule } from '@nestjs/config';
import { Module } from '@nestjs/common';
import { LoggerModule } from 'nestjs-pino';
import { environmentSchema } from './config/environment.schema.js';
import { HealthController } from './health/health.controller.js';
import { DatabaseModule } from './infrastructure/database/database.module.js';
import { AccessControlModule } from './modules/access-control/access-control.module.js';
import { MasterDataModule } from './modules/master-data/master-data.module.js';
import { AuthModule } from './modules/auth/auth.module.js';
import { UsersModule } from './modules/users/users.module.js';
import { AuditModule } from './modules/audit/audit.module.js';
import { AdminModule } from './modules/admin/admin.module.js';
import { SystemModule } from './modules/system/system.module.js';
import { CatalogModule } from './modules/catalog/catalog.module.js';
import { GameModule } from './modules/game/game.module.js';
import { SocialModule } from './modules/social/social.module.js';
import { DigitalModule } from './modules/digital/digital.module.js';
import { MarketplaceModule } from './modules/marketplace/marketplace.module.js';
import { ContentModule } from './modules/content/content.module.js';
import { FinanceModule } from './modules/finance/finance.module.js';
import { CommerceModule } from './modules/commerce/commerce.module.js';
import { NotificationModule } from './modules/notification/notification.module.js';
import { SupportModule } from './modules/support/support.module.js';
import { ReportsModule } from './modules/reports/reports.module.js';
import { IntegrationModule } from './modules/integration/integration.module.js';
import { MembershipsModule } from './modules/memberships/memberships.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, validate: (config) => environmentSchema.parse(config) }),
    LoggerModule.forRoot({
      pinoHttp: {
        level: process.env.LOG_LEVEL ?? 'info',
        redact: { paths: ['req.headers.authorization', 'req.headers.cookie', 'req.headers.x-csrf-token', 'req.headers.x-api-key', 'res.headers.set-cookie'], censor: '[REDACTED]' },
      },
    }),
    DatabaseModule,
    AccessControlModule,
    MasterDataModule,
    AuthModule,
    UsersModule,
    AuditModule,
    AdminModule,
    SystemModule,
    CatalogModule,
    GameModule,
    SocialModule,
    DigitalModule,
    MarketplaceModule,
    ContentModule,
    FinanceModule,
    CommerceModule,
    NotificationModule,
    SupportModule,
    ReportsModule,
    IntegrationModule,
    MembershipsModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
