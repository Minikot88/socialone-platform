import { describe, expect, it } from 'vitest';
import { canActivateMapping } from './provider-contract.js';

describe('game provider mapping safety', () => {
  it('only allows active mappings after verified compatible region and input', () => {
    expect(canActivateMapping({ verification_state: 'pending', region_match: 'exact', input_match: 'exact' })).toBe(false);
    expect(canActivateMapping({ verification_state: 'verified', region_match: 'exact', input_match: 'compatible' })).toBe(true);
    expect(canActivateMapping({ verification_state: 'verified', region_match: 'mismatch', input_match: 'exact' })).toBe(false);
  });
});
