import type { SchemaObject } from '@nestjs/swagger';
import { utcDateTimeOpenApi as utcDateTime } from '../../common/openapi-datetime.js';

const uuid: SchemaObject = { type: 'string', format: 'uuid' };
const activityWindow: SchemaObject = { ...utcDateTime, nullable: true };
const activitySlug: SchemaObject = { type: 'string', maxLength: 160, pattern: '^[a-z0-9]+(?:-[a-z0-9]+)*$' };
const sortOrder: SchemaObject = { type: 'integer', minimum: 0, maximum: 100, default: 0 };

const activityBody: SchemaObject = {
  type: 'object',
  additionalProperties: false,
  required: ['title'],
  description: 'Title and summary do not allow HTML tags. Content rejects script, iframe, object, embed and style tags.',
  properties: {
    title: { type: 'string', minLength: 1, maxLength: 180, description: 'Trimmed before validation.' },
    summary: { type: 'string', maxLength: 1000, description: 'Trimmed before validation.' },
    content: { type: 'string', maxLength: 30000 },
    category: { type: 'string', maxLength: 80, description: 'Trimmed before validation.' },
    target_url: {
      type: 'string', maxLength: 2048,
      description: 'An empty link, safe single-slash internal path or HTTPS URL without credentials.',
    },
    metadata: {
      type: 'object',
      default: {},
      description: 'Keys are 1–64 characters and begin with a lowercase ASCII letter. The remaining characters may be lowercase ASCII letters, digits, underscores or hyphens. Credential and contact keys are rejected.',
      additionalProperties: { oneOf: [{ type: 'string', maxLength: 500 }, { type: 'number' }, { type: 'boolean' }] },
    },
  },
};

const activityFields = {
  content_type: { type: 'string', enum: ['news', 'article', 'event', 'skin', 'guide', 'announcement'] },
  slug: activitySlug,
  status: { type: 'string', enum: ['draft', 'scheduled', 'published', 'paused', 'archived'] },
  starts_at: activityWindow,
  ends_at: activityWindow,
  body: activityBody,
  assets: {
    type: 'array', maxItems: 20,
    description: 'Each asset references a scanned public image with approved rights. Posters require verified 16:9 dimensions.',
    items: {
      type: 'object', additionalProperties: false, required: ['asset_id', 'usage'],
      properties: {
        asset_id: uuid,
        usage: { type: 'string', enum: ['thumbnail', 'banner', 'poster', 'inline'] },
        sort_order: sortOrder,
      },
    },
  },
  placements: {
    type: 'array', maxItems: 20,
    description: 'A placement requires an active market. When both dates are present, the end follows the start.',
    items: {
      type: 'object', additionalProperties: false, required: ['market_id', 'placement'],
      properties: {
        market_id: uuid,
        placement: { type: 'string', enum: ['home_hero', 'home_banner', 'market_banner', 'game_detail_banner', 'event_banner'] },
        sort_order: sortOrder,
        starts_at: activityWindow,
        ends_at: activityWindow,
      },
    },
  },
  targets: {
    type: 'array', maxItems: 50,
    description: 'The target must exist for the given type.',
    items: {
      type: 'object', additionalProperties: false, required: ['target_type', 'target_id'],
      properties: { target_type: { type: 'string', enum: ['market', 'product', 'game'] }, target_id: uuid },
    },
  },
} satisfies Record<string, SchemaObject>;

export const createActivityBodySchema: SchemaObject = {
  type: 'object',
  additionalProperties: false,
  required: ['content_type', 'slug', 'body'],
  description: 'When both activity dates are present, the end follows the start.',
  properties: {
    ...activityFields,
    status: { ...activityFields.status, default: 'draft' },
    assets: { ...activityFields.assets, default: [] },
    placements: { ...activityFields.placements, default: [] },
    targets: { ...activityFields.targets, default: [] },
  },
};

const draftActivityVersionProperties = {
  expected_updated_at: utcDateTime,
  original: {
    type: 'object',
    additionalProperties: false,
    required: ['slug', 'body'],
    properties: {
      slug: { type: 'string' },
      body: { description: 'The exact original JSON snapshot. Any JSON value, including null, may occur in an existing row.' },
    },
  } satisfies SchemaObject,
};

export const updateActivityBodySchema: SchemaObject = {
  oneOf: [
    {
      type: 'object',
      additionalProperties: false,
      minProperties: 1,
      description: 'A partial update. The resulting end follows the start. A supplied body or collection replaces its stored value.',
      properties: activityFields,
    },
    {
      type: 'object',
      additionalProperties: false,
      required: ['slug', 'body', 'expected_updated_at', 'original'],
      description: 'A guarded draft edit. The existing draft, timestamp, original slug and original body must match the saved row.',
      properties: {
        slug: activitySlug,
        body: activityBody,
        ...draftActivityVersionProperties,
      },
    },
    {
      type: 'object',
      additionalProperties: false,
      required: ['status', 'expected_updated_at', 'original'],
      description: 'Archive a matching draft snapshot without altering its content or attachments.',
      properties: { status: { type: 'string', enum: ['archived'] }, ...draftActivityVersionProperties },
    },
  ],
};

const minorAmount: SchemaObject = { type: 'string', pattern: '^(0|[1-9]\\d{0,17})$' };
const promotionCondition: SchemaObject = {
  type: 'object',
  additionalProperties: false,
  required: ['condition_type', 'condition_value'],
  properties: {
    condition_type: { type: 'string', enum: ['minimum_spend', 'market', 'category', 'customer_segment', 'first_order'] },
    condition_value: {
      type: 'object', additionalProperties: true,
      description: 'Condition-specific JSON record. Eligibility uses market_id for market, category_id for category, user_ids or role_codes for customer_segment, and no fields for first_order.',
    },
    sort_order: sortOrder,
  },
  oneOf: [
    {
      properties: {
        condition_type: { type: 'string', enum: ['minimum_spend'] },
        condition_value: {
          type: 'object', additionalProperties: true,
          properties: { minimum_minor: minorAmount, maximum_discount_minor: minorAmount },
        },
      },
    },
    { properties: { condition_type: { type: 'string', enum: ['market', 'category', 'customer_segment', 'first_order'] } } },
  ],
};

const promotionFields = {
  code: {
    type: 'string', minLength: 3, maxLength: 64, pattern: '^[A-Za-z0-9_-]+$',
    description: 'Trimmed before validation.',
  },
  name: { type: 'string', minLength: 1, maxLength: 160, description: 'Trimmed before validation.' },
  status: { type: 'string', enum: ['draft', 'active', 'paused', 'expired'] },
  discount_type: { type: 'string', enum: ['percent', 'fixed'] },
  discount_value: { type: 'string', pattern: '^(?=.*[1-9])0*\\d{1,12}(?:\\.\\d{1,8})?$', description: 'Positive decimal with at most twelve significant integer digits and eight fractional digits.' },
  currency_code: { type: 'string', nullable: true, pattern: '^[A-Z]{3}$' },
  starts_at: utcDateTime,
  ends_at: utcDateTime,
  max_redemptions: { type: 'integer', minimum: 1, maximum: 2147483647, nullable: true },
  per_user_limit: { type: 'integer', minimum: 1, maximum: 100 },
  conditions: { type: 'array', maxItems: 20, items: promotionCondition },
  products: {
    type: 'array', maxItems: 500,
    items: {
      type: 'object',
      additionalProperties: false,
      properties: { product_id: uuid, variant_id: uuid },
      oneOf: [{ required: ['product_id'] }, { required: ['variant_id'] }],
    },
  },
} satisfies Record<string, SchemaObject>;

const fixedDiscount: SchemaObject = {
  required: ['discount_type'],
  properties: {
    discount_type: { type: 'string', enum: ['fixed'] },
    discount_value: { type: 'string', pattern: '^\\d+$' },
    currency_code: { type: 'string', pattern: '^[A-Z]{3}$' },
  },
};
const percentDiscount: SchemaObject = {
  required: ['discount_type'],
  properties: {
    discount_type: { type: 'string', enum: ['percent'] },
    discount_value: { type: 'string', pattern: '^0*(?:[0-9]{1,2}(?:\\.\\d{1,8})?|100(?:\\.0{1,8})?)$' },
  },
};

export const createPromotionBodySchema: SchemaObject = {
  type: 'object',
  additionalProperties: false,
  required: ['code', 'name', 'discount_type', 'discount_value', 'starts_at', 'ends_at'],
  description: 'The end follows the start. Fixed discounts use integer minor units and require a currency. Percentage discounts cannot exceed 100.',
  properties: {
    ...promotionFields,
    status: { ...promotionFields.status, default: 'draft' },
    per_user_limit: { ...promotionFields.per_user_limit, default: 1 },
    conditions: { ...promotionFields.conditions, default: [] },
    products: { ...promotionFields.products, default: [] },
  },
  oneOf: [{ ...fixedDiscount, required: ['discount_type', 'currency_code'] }, percentDiscount],
};

export const updatePromotionBodySchema: SchemaObject = {
  type: 'object',
  additionalProperties: false,
  minProperties: 1,
  description: 'A partial update. The server evaluates the resulting dates, discount and currency together with saved fields. A supplied collection replaces its stored value.',
  properties: promotionFields,
  oneOf: [{ not: { required: ['discount_type'] } }, fixedDiscount, percentDiscount],
};
