export type ConfiguredInputField = { field_key: string; value_type: string; required: boolean; validation: unknown };

export const configuredInputOpenApi = { type: 'object', additionalProperties: true };
export const inputValidationResultOpenApi = {
  type: 'object', additionalProperties: false, required: ['valid', 'errors'],
  properties: { valid: { type: 'boolean' }, errors: { type: 'object', additionalProperties: { type: 'string' } } },
};

export function validateConfiguredInput(fields: ConfiguredInputField[], values: unknown) {
  if (!values || typeof values !== 'object' || Array.isArray(values)) return { valid: false, errors: { _root: 'Input values must be an object' } };
  const input = values as Record<string, unknown>;
  const allowed = new Set(fields.map((field) => field.field_key));
  const errors: Record<string, string> = {};
  for (const field of fields) {
    const value = input[field.field_key];
    if (value === undefined || value === null || value === '') { if (field.required) errors[field.field_key] = 'Required'; continue; }
    const validType = field.value_type === 'text' || field.value_type === 'select' ? typeof value === 'string' : field.value_type === 'decimal' ? typeof value === 'number' && Number.isFinite(value) : field.value_type === 'integer' ? typeof value === 'number' && Number.isSafeInteger(value) : typeof value === 'boolean' && field.value_type === 'boolean';
    if (!validType) errors[field.field_key] = `Expected ${field.value_type}`;
    const rules = field.validation as { min?: number; max?: number; pattern?: string; options?: string[] };
    if (typeof value === 'number' && Number.isFinite(value)) {
      if (rules.min !== undefined && value < rules.min) errors[field.field_key] = 'Value is below the minimum';
      if (rules.max !== undefined && value > rules.max) errors[field.field_key] = 'Value is above the maximum';
    }
    if (typeof value === 'string') {
      if (rules.min !== undefined && value.length < rules.min) errors[field.field_key] = 'Value is too short';
      if (rules.max !== undefined && value.length > rules.max) errors[field.field_key] = 'Value is too long';
      if (rules.pattern) { try { if (!isSafePattern(rules.pattern)) errors[field.field_key] = 'Invalid configured validation rule'; else if (!new RegExp(rules.pattern).test(value)) errors[field.field_key] = 'Value has an invalid format'; } catch { errors[field.field_key] = 'Invalid configured validation rule'; } }
      if (field.value_type === 'select' && (!Array.isArray(rules.options) || !rules.options.includes(value))) errors[field.field_key] = 'Value is not an allowed option';
    }
  }
  for (const key of Object.keys(input)) if (!allowed.has(key)) errors[key] = 'Unknown field';
  return { valid: Object.keys(errors).length === 0, errors };
}

function isSafePattern(pattern: string) {
  return pattern.length <= 128 && !/\\[1-9]|\(\?|\([^)]*[+*][^)]*\)[+*{]/u.test(pattern);
}
