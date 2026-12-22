import { z } from 'zod'

export const CustomerReviewSchema = z.object({
  id: z.string().min(1).max(80),
  display_name: z.string().trim().min(1).max(80),
  rating: z.number().int().min(1).max(5),
  body: z.string().trim().min(10).max(1200),
  created_at: z.string().datetime(),
  verified_purchase: z.boolean(),
}).strict()

export const CustomerReviewPageSchema = z.object({
  items: z.array(CustomerReviewSchema).max(100),
  total: z.number().int().nonnegative(),
  page: z.number().int().positive(),
  page_size: z.number().int().positive().max(100),
  average_rating: z.number().min(0).max(5),
}).strict()

export const CreateCustomerReviewSchema = z.object({
  order_id: z.string().min(1).max(80),
  rating: z.number().int().min(1).max(5),
  body: z.string().trim().min(10).max(1200),
}).strict()

export type CustomerReview = z.infer<typeof CustomerReviewSchema>
export type CustomerReviewPage = z.infer<typeof CustomerReviewPageSchema>
export type CreateCustomerReview = z.infer<typeof CreateCustomerReviewSchema>
