import { useCallback, useEffect, useRef, useState } from 'react';
import { logger } from '../services/logger.ts';
import type { ToastMessage, ToastType } from '../types/index.ts';

export interface UseToastOptions {
  /** Auto-dismiss timeout for info/success toasts in ms (default: 3200) */
  defaultDurationMs?: number;
  /** Auto-dismiss timeout for error toasts in ms (default: 8000) */
  errorDurationMs?: number;
  /** Whether to automatically mirror error toasts to shared logger.error (default: true) */
  logErrors?: boolean;
  /** Logger source name used when logErrors is true (default: 'App') */
  logSource?: string;
}

export interface UseToastResult {
  toast: ToastMessage | null;
  showToast: (message: string, type?: ToastType, details?: unknown) => void;
  dismissToast: () => void;
}

export function useToast(options: UseToastOptions = {}): UseToastResult {
  const {
    defaultDurationMs = 3200,
    errorDurationMs = 8000,
    logErrors = true,
    logSource = 'App',
  } = options;

  const [toast, setToast] = useState<ToastMessage | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearTimer = useCallback(() => {
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const dismissToast = useCallback(() => {
    clearTimer();
    setToast(null);
  }, [clearTimer]);

  const showToast = useCallback(
    (message: string, type: ToastType = 'info', details?: unknown) => {
      clearTimer();
      setToast({ message, type, details });
      if (type === 'error' && logErrors) {
        logger.error(logSource, message, details);
      }
      const timeoutMs = type === 'error' ? errorDurationMs : defaultDurationMs;
      if (timeoutMs > 0) {
        timerRef.current = setTimeout(() => {
          timerRef.current = null;
          setToast((curr) => (curr?.message === message ? null : curr));
        }, timeoutMs);
      }
    },
    [clearTimer, defaultDurationMs, errorDurationMs, logErrors, logSource]
  );

  useEffect(() => clearTimer, [clearTimer]);

  return { toast, showToast, dismissToast };
}
