import { StorageUnavailableError } from "@/lib/storage/local-storage-health";

export type ErrorMessagePair = { default: string; storageUnavailable: string };

export function resolveErrorMessage(error: unknown, messages: ErrorMessagePair): string {
  return error instanceof StorageUnavailableError ? messages.storageUnavailable : messages.default;
}
