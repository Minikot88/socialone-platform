# Database utilities

`backend/prisma/schema.prisma` and `backend/prisma/migrations/` are the single schema and migration authority. This folder is reserved for reviewed SQL utilities, non-production validation, and performance-test scripts only; it must not hold a second migration history. Design and data-dictionary sources remain under `docs/database/`. No database is connected or changed in this foundation.
