import { Module } from '@nestjs/common';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';
import { SessionAuthGuard } from './session-auth.guard.js';
import { EmailDeliveryService } from './email-delivery.service.js';
import { MfaService } from './mfa.service.js';
import { OwnerBootstrapService } from './owner-bootstrap.service.js';
import { LocalAuthenticationProvider } from './local-authentication.provider.js';

@Module({ controllers: [AuthController], providers: [AuthService, SessionAuthGuard, EmailDeliveryService, MfaService, OwnerBootstrapService, LocalAuthenticationProvider], exports: [AuthService, SessionAuthGuard, MfaService, EmailDeliveryService] })
export class AuthModule {}
