import { describe, expect, it } from 'vitest';
import { validateConfiguredInput } from './input-validation.js';

describe('catalog dynamic input validation', () => {
  const fields = [
    { field_key: 'player_id', value_type: 'text', required: true, validation: { min: 3, max: 20, pattern: '^[a-z0-9]+$' } },
    { field_key: 'server_id', value_type: 'integer', required: false, validation: {} },
    { field_key: 'profile_url', value_type: 'text', required: false, validation: { pattern: '^https://.+' } },
  ];
  it('accepts valid required and optional fields', () => {
    expect(validateConfiguredInput(fields, { player_id: 'abc12', server_id: 42, profile_url: 'https://example.test/u' }).valid).toBe(true);
  });
  it('reports missing, wrong type and unknown keys', () => {
    expect(validateConfiguredInput(fields, { extra: 'x', server_id: '42' }).errors).toEqual({ player_id: 'Required', server_id: 'Expected integer', extra: 'Unknown field' });
  });
  it('rejects values that do not match configured input rules', () => {
    expect(validateConfiguredInput(fields, { player_id: 'valid', profile_url: 'http://example.test' }).errors.profile_url).toBe('Value has an invalid format');
  });
  it('rejects unsafe configured patterns before evaluating customer input', () => {
    expect(validateConfiguredInput([{ field_key: 'x', value_type: 'text', required: true, validation: { pattern: '(a+)+$' } }], { x: 'aaaa' }).errors.x).toBe('Invalid configured validation rule');
  });
  it.each(['integer', 'decimal'])('enforces stored %s bounds on numeric inputs', value_type => {
    const field = [{ field_key: 'amount', value_type, required: true, validation: { min: 2, max: 10 } }];
    expect(validateConfiguredInput(field, { amount: 2 }).valid).toBe(true);
    expect(validateConfiguredInput(field, { amount: 10 }).valid).toBe(true);
    expect(validateConfiguredInput(field, { amount: 1 }).errors.amount).toBe('Value is below the minimum');
    expect(validateConfiguredInput(field, { amount: 11 }).errors.amount).toBe('Value is above the maximum');
  });
});
