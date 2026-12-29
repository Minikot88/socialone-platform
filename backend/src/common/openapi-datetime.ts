import { datetimeRegex } from 'zod';

export const utcDateTimeOpenApi = {
  type: 'string',
  pattern: datetimeRegex({ precision: null, offset: false, local: false }).source,
  description: 'UTC timestamp ending in Z. Seconds and fractional seconds are optional.',
};
