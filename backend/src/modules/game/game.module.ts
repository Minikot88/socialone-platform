import { Module } from '@nestjs/common';
import { CatalogModule } from '../catalog/catalog.module.js';
import { AuditModule } from '../audit/audit.module.js';
import { AuthModule } from '../auth/auth.module.js';
import { AccessControlModule } from '../access-control/access-control.module.js';
import { GameController } from './game.controller.js';
import { GameService } from './game.service.js';

@Module({ imports: [CatalogModule, AuditModule, AuthModule, AccessControlModule], controllers: [GameController], providers: [GameService] })
export class GameModule {}
