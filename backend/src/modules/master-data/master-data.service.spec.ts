import { describe, expect, it } from 'vitest';
import { BadRequestException } from '@nestjs/common';
import { MasterDataService } from './master-data.service.js';

describe('MasterDataService validation', () => {
  const service = new MasterDataService({} as never);
  it('rejects malformed master data before touching a database delegate', async () => {
    await expect(service.create('countries', { code: 'USA', name: 'United States' }, 'actor')).rejects.toBeInstanceOf(BadRequestException);
  });
  it('rejects unknown resources', async () => {
    await expect(service.list('unknown', 1, 20)).rejects.toBeInstanceOf(BadRequestException);
  });
});
