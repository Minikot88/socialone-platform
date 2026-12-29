import { createHash } from 'node:crypto';

/** Bounded, read-only projection for the protected provider preview. */
export function projectStoredCatalogMetadata(payload: unknown) {
  const root = payload && typeof payload === 'object' && !Array.isArray(payload) ? payload as Record<string, unknown> : {};
  const nested = root.provider_metadata && typeof root.provider_metadata === 'object' && !Array.isArray(root.provider_metadata)
    ? root.provider_metadata as Record<string, unknown> : {};
  const text = (...keys: string[]) => {
    for (const key of keys) {
      const value = nested[key] ?? root[key];
      if ((typeof value === 'string' && value.length <= 4096 && !/(?:bearer\s+|(?:api[_ -]?key|password|access[_ -]?token|secret)\s*[:=]\s*\S+)/iu.test(value)) ||
          (typeof value === 'number' && Number.isFinite(value)) || typeof value === 'boolean') return String(value);
    }
    return null;
  };
  return { description: text('description', 'product_info'), publisher: text('publisher'), region: text('region', 'region_code'),
    server: text('server', 'server_code'), zone: text('zone', 'zone_id'), currency: text('currency'),
    billing_unit: text('billing_unit', 'rate_unit'), warranty: text('warranty', 'warranty_days'),
    instructions: text('instructions', 'uid_instructions'), delivery_requirements: text('delivery_requirements', 'delivery'),
    terms: text('terms'), source_endpoint: text('source_endpoint') };
}

const rexzySystems = {
  'game-topup': { product_type: 'game', label: 'เติมเกม' },
  'mobile-topup': { product_type: 'mobile', label: 'เติมเงินมือถือ' },
  'cash-card': { product_type: 'prepaid', label: 'บัตรเติมเงิน' },
} as const;

/** A stored URL is evidence of a reference, never evidence of image rights. */
export function rexzyImageReferenceState(payload: unknown): 'missing' | 'invalid' | 'unverified' {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload) || !('image_url' in payload) ||
      payload.image_url === null || payload.image_url === '') return 'missing';
  if (typeof payload.image_url !== 'string' || payload.image_url.length > 2048) return 'invalid';
  try {
    const url = new URL(payload.image_url);
    return url.protocol === 'https:' && !url.username && !url.password ? 'unverified' : 'invalid';
  } catch { return 'invalid'; }
}

/** Suggestions for internal review only. Provider labels never authorize publication. */
export function normalizeProviderCategory(provider: 'rexzy' | 'ads4u' | 'byshop', externalId: string, payload: unknown) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) return null;
  const fields = payload as Record<string, unknown>;
  if (provider === 'rexzy') {
    if (fields.company_id !== externalId || typeof fields.system !== 'string' || !Object.hasOwn(rexzySystems, fields.system)) return null;
    const system = fields.system as keyof typeof rexzySystems;
    return { identity: `rexzy:system:${system}`, label: rexzySystems[system].label, product_type: rexzySystems[system].product_type, review_required: true as const };
  }
  if (provider === 'ads4u' && fields.provider_service_id !== externalId) return null;
  if (provider === 'byshop' && fields.id !== externalId) return null;
  const label = normalizeProviderCategoryLabel(fields.category);
  if (!label) return null;
  const digest = createHash('sha256').update(label).digest('hex');
  return { identity: `${provider}:category:${digest}`, label, product_type: null, review_required: true as const };
}

export function normalizeProviderCategoryLabel(value: unknown) {
  if (typeof value !== 'string') return null;
  const label = value.normalize('NFC').trim().replace(/\s+/gu, ' ');
  if (!label || label.length > 240 || /[<>]/u.test(label) || [...label].some(char => {
    const point = char.codePointAt(0)!;
    return point < 32 || point === 127;
  })) return null;
  return label;
}

/** Internal review metadata only. Unverified rate units never become retail prices. */
export function normalizeAds4uService(externalId: string, payload: unknown) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) return null;
  const fields = payload as Record<string, unknown>;
  if (fields.provider_service_id !== externalId || !/^\d{1,20}$/u.test(externalId)) return null;
  const text = (value: unknown) => typeof value === 'string' && value.trim().length > 0 && value.trim().length <= 120 && !/[<>]/u.test(value) &&
    ![...value].some(char => { const point = char.codePointAt(0)!; return point < 32 || point === 127; }) ? value.trim() : null;
  const decimal = (value: unknown) => typeof value === 'string' && /^\d{1,12}(?:\.\d{1,8})?$/u.test(value) ? value : null;
  const integer = (value: unknown) => typeof value === 'string' && /^\d{1,12}$/u.test(value) ? value : null;
  const flag = (value: unknown) => value === true || value === 'true' || value === '1' ? true : value === false || value === 'false' || value === '0' ? false : null;
  const minimum = integer(fields.minimum), maximum = integer(fields.maximum);
  return {
    service_id: externalId, category_suggestion: normalizeProviderCategory('ads4u', externalId, payload),
    service_type: text(fields.service_type), rate: decimal(fields.rate),
    minimum, maximum, quantity_bounds_valid: minimum !== null && maximum !== null && BigInt(minimum) <= BigInt(maximum),
    refill: flag(fields.refill), cancel: flag(fields.cancel),
    rate_currency: null, rate_unit: null, publication_requires_review: true as const,
  };
}

/** Only return known field names and requirement states from the stored Rexzy contract. */
export function normalizeRexzyInputRequirements(contract: unknown) {
  if (!contract || typeof contract !== 'object' || Array.isArray(contract) || !('state' in contract) ||
      !('fields' in contract) || !Array.isArray(contract.fields)) return null;
  const state = contract.state;
  if (state !== 'verified' && state !== 'partial' && state !== 'verified_no_extra_fields') return null;
  type Field = { name: 'account' | 'phone' | 'server'; requirement: 'required' | 'per_product_unverified' };
  const fields = (contract.fields as unknown[]).flatMap<Field>(field => {
    if (!field || typeof field !== 'object' || !('type' in field) || field.type !== 'string' ||
        !('name' in field) || !('required' in field)) return [];
    if ((field.name === 'account' || field.name === 'phone') && field.required === true) {
      return [{ name: field.name, requirement: 'required' }];
    }
    if (field.name === 'server' && field.required === 'per_product_unverified') {
      return [{ name: 'server', requirement: 'per_product_unverified' }];
    }
    return [];
  });
  if (fields.length !== contract.fields.length || new Set(fields.map(field => field.name)).size !== fields.length) return null;
  if (state === 'verified_no_extra_fields' ? fields.length > 0 : fields.length === 0) return null;
  return { state, fields };
}

/** Bind an operator's draft selection to the stored fields used for staging. */
export function ads4uDraftSourceFingerprint(source: {
  id: string; external_product_id: string; name: string; sync_state: string; source_payload_redacted: unknown;
}) {
  const metadata = normalizeAds4uService(source.external_product_id, source.source_payload_redacted);
  return createHash('sha256').update(JSON.stringify([
    source.id, source.external_product_id, source.name, source.sync_state, metadata,
  ])).digest('hex');
}
