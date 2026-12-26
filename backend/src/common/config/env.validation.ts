import { z } from 'zod';

export const EnvSchema = z.object({
  DATABASE_URL: z.url({
    protocol: /^postgres(ql)?$/,
    message: 'DATABASE_URL must start with postgres:// or postgresql://',
  }),
  NODE_ENV: z.enum(['development', 'test', 'production']),
  PORT: z.coerce.number().int().min(1).max(65535),

  CORS_ORIGIN: z.url({
    protocol: /^https?$/,
    message: 'CORS_ORIGIN must be an HTTP or HTTPS URL',
  }),
});

export type EnvSchemaType = z.infer<typeof EnvSchema>;
