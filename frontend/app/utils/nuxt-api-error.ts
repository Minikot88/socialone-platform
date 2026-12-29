import { ApiRequestError } from "@socialone/api-client";

export function asNuxtApiError(cause: unknown): never {
  if (cause instanceof ApiRequestError) throw createError({ statusCode: cause.status });
  throw cause;
}
