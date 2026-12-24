import { Module } from '@nestjs/common';
import { MasterDataController } from './master-data.controller.js';
import { MasterDataService } from './master-data.service.js';
import { AuthModule } from '../auth/auth.module.js';
import { AccessControlModule } from '../access-control/access-control.module.js';

@Module({ imports: [AuthModule, AccessControlModule], controllers: [MasterDataController], providers: [MasterDataService] })
export class MasterDataModule {}
