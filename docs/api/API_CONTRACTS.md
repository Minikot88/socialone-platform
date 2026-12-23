# API Contracts

Status: requirements and target only. The new backend/API implementation has not started.

NestJS is the API authority. Use versioned REST/JSON contracts, generated OpenAPI documentation, Zod validation at contract boundaries, and a typed frontend HTTP adapter. Nuxt server routes must not duplicate backend business logic. Preserve canonical V49 screen/action IDs in requirements and map them explicitly when new API contracts are designed.

Provider behavior and limits are documented in [Provider Integration](../integrations/PROVIDER_INTEGRATION.md). Database design is in [Database Design](../database/DATABASE_DESIGN.md); contracts are not Prisma models. Legacy API behavior is historical evidence and is not a compatibility requirement unless separately approved.
