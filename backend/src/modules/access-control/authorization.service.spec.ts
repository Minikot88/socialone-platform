import { describe, expect, it } from 'vitest';
import { AuthorizationService } from './authorization.service.js';

describe('AuthorizationService ownership policy', () => {
  const service = new AuthorizationService({} as never);
  it('allows owner access or an explicit permission and denies others by default', () => {
    expect(service.canAccessOwnedResource('u1', 'u1', false)).toBe(true);
    expect(service.canAccessOwnedResource('u2', 'u1', true)).toBe(true);
    expect(service.canAccessOwnedResource('u2', 'u1', false)).toBe(false);
  });
});
