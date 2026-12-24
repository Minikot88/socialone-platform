# API Contracts

Status: Phase 05 and Phase 06A implementation in progress; OpenAPI is served by NestJS at `/api/v1/docs`.

NestJS is the API authority. Use versioned REST/JSON contracts, generated OpenAPI documentation, Zod validation at contract boundaries, and a typed frontend HTTP adapter. Nuxt server routes must not duplicate backend business logic. Preserve canonical V49 screen/action IDs in requirements and map them explicitly when new API contracts are designed.

Catalog public read endpoints include `GET /api/v1/catalog/markets`, `GET /api/v1/catalog/products`, `GET /api/v1/catalog/products/:id`, variant availability/input requirements and input validation. Protected management endpoints cover market create/update, product create/update/archive, variant create/update, category/image/tag links, effective prices/history, pricing rule create/list/enable/disable/preview, inventory adjustment and movement history. Prices are returned as integer minor-unit strings. Provider behavior and limits are documented in [Provider Integration](../integrations/PROVIDER_INTEGRATION.md). Database design is in [Database Design](../database/DATABASE_DESIGN.md); contracts are not Prisma models. Legacy API behavior is historical evidence and is not a compatibility requirement unless separately approved.
