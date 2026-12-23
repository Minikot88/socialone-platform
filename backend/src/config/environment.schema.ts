import { z } from 'zod';

export const environmentSchema = z.object({
  HOST: z.string().ip().default('127.0.0.1'),
  PORT: z.coerce.number().int().min(1).max(65535).default(3001),
  FRONTEND_ORIGIN: z.string().url().default('http://127.0.0.1:3000'),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),
});
export type AppEnvironment = z.infer<typeof environmentSchema>;
