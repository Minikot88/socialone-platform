export function assertNever(value: never, context = 'Unexpected value'): never {
  throw new Error(`${context}: ${String(value)}`);
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
