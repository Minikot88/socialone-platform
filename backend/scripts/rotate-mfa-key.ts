import 'reflect-metadata';
import dotenv from 'dotenv';
import { PrismaService } from '../src/infrastructure/database/prisma.service.js';
import { MfaService } from '../src/modules/auth/mfa.service.js';

dotenv.config({ path: '.env' });
const apply = process.argv.includes('--apply');
if (!process.env.MFA_ENCRYPTION_KEY_PREVIOUS) throw new Error('Set the old key as MFA_ENCRYPTION_KEY_PREVIOUS and the new key as MFA_ENCRYPTION_KEY before rotation');
if (!apply) throw new Error('No changes made. Pass --apply to re-encrypt stored TOTP secrets');

const prisma = new PrismaService();
await prisma.$connect();
try {
  const mfa = new MfaService(prisma);
  const updated = await mfa.reencryptStoredSecrets();
  process.stdout.write(`Re-encrypted ${updated} TOTP secret records. Key values redacted.\n`);
} finally {
  await prisma.$disconnect();
}
