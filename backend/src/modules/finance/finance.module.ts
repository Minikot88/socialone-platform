import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { AccessControlModule } from '../access-control/access-control.module.js';
import { FinanceController } from './finance.controller.js';
import { FinanceService } from './finance.service.js';
import { LedgerService } from './ledger.service.js';

@Module({ imports: [AuthModule, AccessControlModule], controllers: [FinanceController], providers: [FinanceService, LedgerService], exports: [FinanceService, LedgerService] })
export class FinanceModule {}
