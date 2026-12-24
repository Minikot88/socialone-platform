import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { AccessControlModule } from '../access-control/access-control.module.js';
import { FinanceController } from './finance.controller.js';
import { FinanceService } from './finance.service.js';
import { LedgerService } from './ledger.service.js';
import { WalletOperationsService } from './wallet-operations.service.js';
import { NotificationModule } from '../notification/notification.module.js';

@Module({ imports: [AuthModule, AccessControlModule, NotificationModule], controllers: [FinanceController], providers: [FinanceService, LedgerService, WalletOperationsService], exports: [FinanceService, LedgerService, WalletOperationsService] })
export class FinanceModule {}
