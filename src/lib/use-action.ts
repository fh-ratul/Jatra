"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { errorMessage } from "@/lib/api";

type Options<T> = {
  /** Toast on success; a function gets the result. */
  success?: string | ((result: T) => string);
  /** Re-render server components afterwards (default true). */
  refresh?: boolean;
  /** Called with the error before the toast, e.g. to mark form fields. */
  onError?: (error: unknown) => void;
};

/**
 * Runs an API call from a client component: tracks pending state, shows the server's error
 * message as a toast, and refreshes server data on success.
 */
export function useAction() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [refreshing, startTransition] = useTransition();

  async function run<T>(fn: () => Promise<T>, options: Options<T> = {}): Promise<T | undefined> {
    setBusy(true);
    try {
      const result = await fn();
      const message = typeof options.success === "function" ? options.success(result) : options.success;
      if (message) toast.success(message);
      if (options.refresh !== false) startTransition(() => router.refresh());
      return result;
    } catch (error) {
      options.onError?.(error);
      toast.error(errorMessage(error));
      return undefined;
    } finally {
      setBusy(false);
    }
  }

  return { run, pending: busy || refreshing };
}
