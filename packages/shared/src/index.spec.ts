import { describe, expect, it } from 'vitest';
import { assertNever, isRecord } from './index.js';

describe('shared foundation helpers', () => {
  it('recognizes plain object records', () => {
    expect(isRecord({ ready: true })).toBe(true);
    expect(isRecord(null)).toBe(false);
    expect(isRecord([])).toBe(false);
  });
  it('keeps an exhaustive-branch failure readable', () => {
    expect(() => assertNever('unexpected' as never, 'state')).toThrow('state: unexpected');
  });
});
