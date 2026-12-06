import { useState, useCallback, useRef, useEffect } from 'react';
import { writeTextToClipboard } from '../utils/clipboard.ts';

export interface UseClipboardOptions {
  timeout?: number;
}

export function useClipboard(options: UseClipboardOptions = {}) {
  const { timeout = 2000 } = options;
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const timeoutRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timeoutRef.current !== null) {
        window.clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  const copy = useCallback(
    async (text: string, id: string = 'default'): Promise<boolean> => {
      if (!text) return false;
      const success = await writeTextToClipboard(text);
      if (success) {
        setCopiedId(id);
        if (timeoutRef.current !== null) {
          window.clearTimeout(timeoutRef.current);
        }
        timeoutRef.current = window.setTimeout(() => {
          setCopiedId(null);
          timeoutRef.current = null;
        }, timeout);
      }
      return success;
    },
    [timeout]
  );

  const isCopied = useCallback(
    (id: string = 'default') => copiedId === id,
    [copiedId]
  );

  return {
    copy,
    copiedId,
    isCopied,
    hasCopied: copiedId !== null,
  };
}
