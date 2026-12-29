// Only documented catalog fields may cross the persistence boundary. Unknown fields,
// credentials, customer data and signed URLs are deliberately excluded.
const fields = new Set([
  'description', 'product_info', 'publisher', 'category', 'category_name', 'type', 'service_type',
  'region', 'region_code', 'server', 'server_code', 'zone', 'zone_id', 'required_inputs',
  'input_validation', 'validation', 'instructions', 'uid_instructions', 'currency', 'unit',
  'billing_unit', 'rate_unit', 'warranty', 'warranty_days', 'refill', 'cancel', 'delivery',
  'delivery_requirements', 'terms', 'availability', 'stock', 'status', 'image_url', 'img',
  'logo', 'logo_url', 'cover', 'cover_url', 'version', 'source_version',
  'name', 'label', 'field', 'field_key', 'type', 'required', 'min', 'max', 'pattern', 'options',
]);
const sensitive = /(?:bearer\s+|(?:api[_ -]?key|password|access[_ -]?token|secret)\s*[:=]\s*\S+)/iu;

function safeValue(value, depth) {
  if (value === null || typeof value === 'boolean') return value;
  if (typeof value === 'number') return Number.isFinite(value) ? value : undefined;
  if (typeof value === 'string') {
    if (value.length > 4096 || sensitive.test(value) || /[\u0000-\u0008\u000b\u000c\u000e-\u001f]/u.test(value)) return undefined;
    if (/^https?:\/\//iu.test(value)) {
      try {
        const url = new URL(value);
        if (url.protocol !== 'https:' || url.username || url.password || url.search || url.hash) return undefined;
      } catch { return undefined; }
    }
    return value;
  }
  if (depth <= 0) return undefined;
  if (Array.isArray(value)) {
    if (value.length > 500) return undefined;
    return value.map(item => safeValue(item, depth - 1)).filter(item => item !== undefined);
  }
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).filter(([key]) => fields.has(key))
      .map(([key, item]) => [key, safeValue(item, depth - 1)]).filter(([, item]) => item !== undefined));
  }
  return undefined;
}

export function catalogMetadata(source) {
  if (!source || typeof source !== 'object' || Array.isArray(source)) return {};
  return safeValue(source, 4) ?? {};
}

export function publicCatalogImage(value) {
  if (typeof value !== 'string') return null;
  const safe = safeValue(value, 0);
  if (typeof safe !== 'string') return null;
  try { return new URL(safe).protocol === 'https:' ? safe : null; } catch { return null; }
}
