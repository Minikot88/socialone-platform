# Acceptance Criteria

## Reset foundation

- Canonical Windows root is `D:\git\socialone-platform` on `main`.
- Approved target architecture and V49 requirements are present in canonical docs/references.
- Nuxt 4 and NestJS/Fastify workspace skeletons are isolated from legacy runtime code.
- `pnpm-workspace.yaml`, lockfile and package metadata are consistent.
- No secret values are tracked.
- No legacy test result is used as evidence for the new architecture.

## Implementation status

Phase 09 implementation and acceptance are tracked in [Master V4](../../SOCIALONE_MASTER_V4.md#master-execution-queue). Use the preserved [V49 screen inventory](../../references/requirements/SCREEN_INVENTORY_V49.md) and [action inventory](../../references/requirements/ACTION_INVENTORY_V49.md) for the original IDs and interaction requirements.

The route check establishes that 110 canonical surfaces resolve. Guest fixture layout and semantic checks cover the displayed unauthenticated states. Authentic user actions, all Admin CRUD and inline modes, visual parity and business outcomes require their own evidence. Exercise financial behavior using isolated automated fixtures. The responsive matrix includes 110 screens, 17 viewports, two themes and three engines for 11,220 cases. Include PWA recovery and browser console/API error checks in the Phase 09 gate.
