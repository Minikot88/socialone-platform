import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import nodemailer from 'nodemailer';
import { environmentSchema } from '../../config/environment.schema.js';

@Injectable()
export class EmailDeliveryService {
  private readonly environment = environmentSchema.parse(process.env);

  get configured(): boolean {
    return Boolean(this.environment.SMTP_HOST && this.environment.SMTP_PORT && this.environment.SMTP_USER && this.environment.SMTP_PASSWORD && this.environment.SMTP_FROM);
  }

  async send(to: string, subject: string, text: string): Promise<void> {
    if (!this.configured) throw new ServiceUnavailableException('Email delivery is not configured');
    try {
      const transport = nodemailer.createTransport({
        host: this.environment.SMTP_HOST,
        port: this.environment.SMTP_PORT,
        secure: this.environment.SMTP_SECURE,
        requireTLS: true,
        auth: { user: this.environment.SMTP_USER, pass: this.environment.SMTP_PASSWORD },
        connectionTimeout: 5000,
        greetingTimeout: 5000,
        socketTimeout: 10000,
      });
      try { await transport.sendMail({ from: this.environment.SMTP_FROM, to, subject, text }); }
      finally { transport.close(); }
    } catch {
      throw new ServiceUnavailableException('Email delivery is temporarily unavailable');
    }
  }
}
