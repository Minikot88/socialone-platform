import { z } from 'zod'

export const GameOrderStateSchema = z.enum(['review', 'processing', 'success', 'failed', 'pending', 'unknown'])
export const OrderErrorSchema = z.object({
  code: z.string().min(1).max(80),
  message: z.string().min(1).max(500),
  retryable: z.boolean(),
  outcome_known: z.boolean(),
}).strict()

export const GameOrderDetailsSchema = z.object({
  id: z.string().min(1).max(80),
  state: GameOrderStateSchema,
  game_name: z.string().min(1).max(120),
  package_name: z.string().min(1).max(120),
  player_uid: z.string().min(1).max(80),
  total_minor: z.number().int().nonnegative(),
  currency: z.string().length(3),
  created_at: z.string().datetime().nullable(),
  error: OrderErrorSchema.nullable(),
}).strict()

export const CreateGameOrderSchema = z.object({
  package_id: z.number().int().positive(),
  player_uid: z.string().trim().min(1).max(80),
  idempotency_key: z.string().uuid(),
  expected_total_minor: z.number().int().nonnegative(),
}).strict()

export const GameOrderProcessResultSchema = z.object({
  order: GameOrderDetailsSchema,
  accepted: z.boolean(),
}).strict()
export const GameOrderReviewSchema = z.object({
  package_id: z.number().int().positive(),
  game_name: z.string().min(1).max(120),
  package_name: z.string().min(1).max(120),
  player_uid: z.string().trim().min(1).max(80),
  total_minor: z.number().int().nonnegative(),
  currency: z.string().length(3),
  quote_id: z.string().uuid(),
}).strict()

export type GameOrderState = z.infer<typeof GameOrderStateSchema>
export type OrderError = z.infer<typeof OrderErrorSchema>
export type GameOrderDetails = z.infer<typeof GameOrderDetailsSchema>
export type CreateGameOrder = z.infer<typeof CreateGameOrderSchema>
export type GameOrderProcessResult = z.infer<typeof GameOrderProcessResultSchema>
export type GameOrderReview = z.infer<typeof GameOrderReviewSchema>
