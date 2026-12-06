import { useCallback, useEffect, useId, useRef, useState } from 'react';
import type React from 'react';
import {
  extractPathFromDropDataTransfer,
  nativeDragDropCoordinator,
  normalizeDroppedPath,
} from '../utils/pathDrop.ts';

export interface UsePathDropTargetOptions {
  disabled?: boolean;
  readOnly?: boolean;
  priority?: number;
  acceptUrls?: boolean;
  onDropPath?: (path: string) => void;
  onDropPaths?: (paths: string[]) => void;
}

export interface PathDropDragProps {
  onDragEnter: (e: React.DragEvent<HTMLElement>) => void;
  onDragOver: (e: React.DragEvent<HTMLElement>) => void;
  onDragLeave: (e: React.DragEvent<HTMLElement>) => void;
  onDrop: (e: React.DragEvent<HTMLElement>) => void;
}

export interface UsePathDropTargetResult {
  dropRef: (node: HTMLElement | null) => void;
  isDragOver: boolean;
  dragProps: PathDropDragProps;
}

type MarkedNativeEvent = Event & { __pvDropHandled?: boolean };

export function isDropEventHandledByChild(nativeEvent: Event): boolean {
  return Boolean((nativeEvent as MarkedNativeEvent).__pvDropHandled);
}

export function markDropEventHandled(nativeEvent: Event): void {
  (nativeEvent as MarkedNativeEvent).__pvDropHandled = true;
}

export function usePathDropTarget(
  options: UsePathDropTargetOptions
): UsePathDropTargetResult {
  const {
    disabled = false,
    readOnly = false,
    priority = 10,
    acceptUrls = false,
    onDropPath,
    onDropPaths,
  } = options;

  const isInactive = disabled || readOnly;
  const targetId = useId();
  const elementRef = useRef<HTMLElement | null>(null);
  const [isNativeDragOver, setIsNativeDragOver] = useState(false);
  const [isHtmlDragOver, setIsHtmlDragOver] = useState(false);
  const htmlDragDepthRef = useRef(0);

  const callbacksRef = useRef({ onDropPath, onDropPaths });
  useEffect(() => {
    callbacksRef.current = { onDropPath, onDropPaths };
  }, [onDropPath, onDropPaths]);

  if (isInactive && isHtmlDragOver) {
    setIsHtmlDragOver(false);
  }
  if (isInactive && isNativeDragOver) {
    setIsNativeDragOver(false);
  }

  const syncRegistration = useCallback(
    (el: HTMLElement | null) => {
      nativeDragDropCoordinator.update({
        id: targetId,
        element: el,
        priority,
        disabled: isInactive,
        onDragStateChange: (over) => {
          setIsNativeDragOver(over);
        },
        onDrop: (paths) => {
          const normalized = paths.map((p) => normalizeDroppedPath(p)).filter(Boolean);
          if (normalized.length === 0) return;
          if (callbacksRef.current.onDropPaths) {
            callbacksRef.current.onDropPaths(normalized);
          } else {
            callbacksRef.current.onDropPath?.(normalized[0]);
          }
        },
      });
    },
    [targetId, priority, isInactive]
  );

  useEffect(() => {
    const unregister = nativeDragDropCoordinator.register({
      id: targetId,
      element: elementRef.current,
      priority,
      disabled: isInactive,
      onDragStateChange: (over) => {
        setIsNativeDragOver(over);
      },
      onDrop: (paths) => {
        const normalized = paths.map((p) => normalizeDroppedPath(p)).filter(Boolean);
        if (normalized.length === 0) return;
        if (callbacksRef.current.onDropPaths) {
          callbacksRef.current.onDropPaths(normalized);
        } else {
          callbacksRef.current.onDropPath?.(normalized[0]);
        }
      },
    });
    return () => {
      setIsNativeDragOver(false);
      unregister();
    };
  }, [targetId, priority, isInactive]);

  useEffect(() => {
    if (isInactive) {
      htmlDragDepthRef.current = 0;
    }
  }, [isInactive]);

  const dropRef = useCallback(
    (node: HTMLElement | null) => {
      elementRef.current = node;
      syncRegistration(node);
    },
    [syncRegistration]
  );

  const onDragEnter = useCallback(
    (e: React.DragEvent<HTMLElement>) => {
      if (isInactive) return;
      e.preventDefault();
      htmlDragDepthRef.current += 1;
      setIsHtmlDragOver(true);
    },
    [isInactive]
  );

  const onDragOver = useCallback(
    (e: React.DragEvent<HTMLElement>) => {
      if (isInactive) return;
      e.preventDefault();
      e.dataTransfer.dropEffect = 'copy';
    },
    [isInactive]
  );

  const onDragLeave = useCallback(
    (e: React.DragEvent<HTMLElement>) => {
      if (isInactive) return;
      e.preventDefault();
      htmlDragDepthRef.current = Math.max(0, htmlDragDepthRef.current - 1);
      if (htmlDragDepthRef.current === 0) {
        setIsHtmlDragOver(false);
      }
    },
    [isInactive]
  );

  const onDrop = useCallback(
    (e: React.DragEvent<HTMLElement>) => {
      htmlDragDepthRef.current = 0;
      setIsHtmlDragOver(false);
      if (isInactive) return;
      if (isDropEventHandledByChild(e.nativeEvent)) return;

      const extracted = extractPathFromDropDataTransfer(e.dataTransfer, { acceptUrls });
      if (!extracted) return;

      e.preventDefault();
      markDropEventHandled(e.nativeEvent);
      if (callbacksRef.current.onDropPaths) {
        callbacksRef.current.onDropPaths([extracted]);
      } else {
        callbacksRef.current.onDropPath?.(extracted);
      }
    },
    [isInactive, acceptUrls]
  );

  return {
    dropRef,
    isDragOver: !isInactive && (isNativeDragOver || isHtmlDragOver),
    dragProps: {
      onDragEnter,
      onDragOver,
      onDragLeave,
      onDrop,
    },
  };
}
