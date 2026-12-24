import { describe, expect, it } from 'vitest';
import { parseServerIdentity } from './server-identity.js';

describe('game server identifiers', () => {
  it('preserves leading zeroes as string identifiers', () => {
    expect(parseServerIdentity('00123')).toBe('00123');
    expect(parseServerIdentity(123)).toBeUndefined();
  });
});
