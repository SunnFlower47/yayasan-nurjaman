import { AppError } from "@/lib/errors";
import {
  LastSuperAdminError,
  OptimisticUserConcurrencyError,
} from "../repositories/user-admin.repository";
import type { UserMutationResult } from "../types";

export function toActionErrorResult<T = undefined>(
  err: unknown,
  fallbackMessage: string
): UserMutationResult<T> {
  if (
    err instanceof OptimisticUserConcurrencyError ||
    err instanceof LastSuperAdminError ||
    (err instanceof AppError && err.isOperational)
  ) {
    return { success: false, error: err.message };
  }
  return {
    success: false,
    error: err instanceof Error ? err.message : fallbackMessage,
  };
}
