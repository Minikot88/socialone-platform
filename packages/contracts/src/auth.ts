import { z } from 'zod'

export const AuthErrorSchema = z.object({ code: z.string().min(1).max(80), message: z.string().min(1).max(500) }).strict()
export const EmailVerificationRequestSchema = z.object({ email: z.string().trim().email().max(254), code: z.string().regex(/^\d{6}$/) }).strict()
export const EmailVerificationConfirmSchema = z.object({ challenge_id: z.string().min(1).max(160), code: z.string().regex(/^\d{6}$/) }).strict()
export const EmailVerificationResultSchema = z.object({ verified: z.boolean(), expires_at: z.string().datetime().nullable() }).strict()
export const ResendVerificationRequestSchema = z.object({ email: z.string().trim().email().max(254) }).strict()
export const ResendVerificationResultSchema = z.object({ challenge_id: z.string().min(1).max(160), accepted: z.boolean(), expires_at: z.string().datetime(), recipient_hint: z.string().min(1).max(254), local_test_code: z.string().regex(/^\d{6}$/).optional() }).strict()
export const MfaVerifyRequestSchema = z.object({ challenge_id: z.string().min(1).max(160), code: z.string().regex(/^\d{6}$/) }).strict()
export const MfaVerifyResultSchema = z.object({ verified: z.boolean(), expires_at: z.string().datetime().nullable() }).strict()
export const MfaEnrollmentRequestSchema = z.object({ method: z.literal('totp') }).strict()
export const MfaEnrollmentResultSchema = z.object({ enrollment_id: z.string().min(1).max(160), provisioning_uri: z.string().url(), expires_at: z.string().datetime(), local_test_code: z.string().regex(/^\d{6}$/).optional() }).strict()

export type EmailVerificationRequest = z.infer<typeof EmailVerificationRequestSchema>
export type EmailVerificationConfirm = z.infer<typeof EmailVerificationConfirmSchema>
export type EmailVerificationResult = z.infer<typeof EmailVerificationResultSchema>
export type ResendVerificationRequest = z.infer<typeof ResendVerificationRequestSchema>
export type ResendVerificationResult = z.infer<typeof ResendVerificationResultSchema>
export type MfaVerifyRequest = z.infer<typeof MfaVerifyRequestSchema>
export type MfaVerifyResult = z.infer<typeof MfaVerifyResultSchema>
export type MfaEnrollmentRequest = z.infer<typeof MfaEnrollmentRequestSchema>
export type MfaEnrollmentResult = z.infer<typeof MfaEnrollmentResultSchema>
