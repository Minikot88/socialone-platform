# API Contracts

Status: Phase 05 and Phase 06A implementation in progress; OpenAPI is served by NestJS at `/api/v1/docs`.

NestJS is the API authority. Use versioned REST/JSON contracts, generated OpenAPI documentation, Zod validation at contract boundaries, and a typed frontend HTTP adapter. Nuxt server routes must not duplicate backend business logic. Preserve canonical V49 screen/action IDs in requirements and map them explicitly when new API contracts are designed.

Catalog public read endpoints are `GET /api/v1/catalog/products`, `GET /api/v1/catalog/variants/:id/availability`, and `POST /api/v1/catalog/variants/:id/input-validation`. Protected management endpoints create/update products and variants, set prices, publish input schemas, adjust inventory, create pricing rules, and read price/stock movement history. Prices are returned as integer minor-unit strings. Provider behavior and limits are documented in [Provider Integration](../integrations/PROVIDER_INTEGRATION.md). Database design is in [Database Design](../database/DATABASE_DESIGN.md); contracts are not Prisma models. Legacy API behavior is historical evidence and is not a compatibility requirement unless separately approved.
