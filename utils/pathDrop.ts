import { getCurrentWindow } from '@tauri-apps/api/window';

export interface DropPosition {
  x: number;
  y: number;
}

export interface NativeDropTargetRecord {
  id: string;
  element: HTMLElement | null;
  priority?: number;
  disabled?: boolean;
  onDragStateChange?: (isOver: boolean, paths?: string[]) => void;
  onDrop: (paths: string[]) => void;
}

export interface ExtractDroppedPathOptions {
  acceptUrls?: boolean;
}

export function decodeFileUriPath(raw: string): string | null {
  if (!/^file:\/\//i.test(raw)) return raw;
  try {
    let decoded = decodeURIComponent(raw.replace(/^file:\/\//i, ''));
    if (/^\/[a-zA-Z]:/.test(decoded)) {
      decoded = decoded.slice(1);
    } else if (!/^[a-zA-Z]:/.test(decoded) && !decoded.startsWith('/')) {
      decoded = `/${decoded}`;
    }
    return decoded;
  } catch {
    return null;
  }
}

export function normalizeDroppedPath(raw: string): string {
  const clean = raw.trim().replace(/^["']|["']$/g, '');
  if (/^file:\/\//i.test(clean)) {
    return decodeFileUriPath(clean) ?? clean.replace(/^file:\/\//i, '');
  }
  return clean;
}

export function looksLikeFilesystemPath(raw: string): boolean {
  const v = raw.trim();
  if (!v) return false;
  return (
    /^[a-zA-Z]:(?:[\\/]|$)/.test(v) ||
    v.startsWith('\\\\') ||
    v.startsWith('/') ||
    v.startsWith('~/') ||
    /^file:\/\//i.test(v)
  );
}

export function isRemoteHttpUrl(raw: string): boolean {
  return /^https?:\/\//i.test(raw.trim());
}

export interface DataTransferLike {
  files?: ArrayLike<File & { path?: string }> | null;
  getData?: (format: string) => string;
}

export function extractPathFromDropDataTransfer(
  dataTransfer: DataTransferLike | null | undefined,
  options?: ExtractDroppedPathOptions
): string | null {
  if (!dataTransfer) return null;

  if (dataTransfer.files && dataTransfer.files.length > 0) {
    for (let i = 0; i < dataTransfer.files.length; i += 1) {
      const file = dataTransfer.files[i];
      if (file && typeof file.path === 'string' && file.path.trim()) {
        return normalizeDroppedPath(file.path);
      }
    }
  }

  if (typeof dataTransfer.getData !== 'function') return null;
  const raw = dataTransfer.getData('text/uri-list') || dataTransfer.getData('text/plain') || '';
  if (!raw.trim()) return null;

  const lines = raw
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith('#'));
  const first = lines[0];
  if (!first) return null;

  if (options?.acceptUrls && isRemoteHttpUrl(first)) {
    return first;
  }

  const normalized = normalizeDroppedPath(first);
  if (looksLikeFilesystemPath(first) || looksLikeFilesystemPath(normalized)) {
    return normalized;
  }
  return null;
}

export interface DropTargetElementLike {
  contains: (node: never) => boolean;
  getBoundingClientRect?: () => { width: number; height: number };
  isConnected?: boolean;
}

export interface DropTargetHitCandidate {
  id: string;
  element: DropTargetElementLike | null;
  priority?: number;
  disabled?: boolean;
}

export function selectBestDropTarget<T extends DropTargetHitCandidate>(
  targets: readonly T[],
  hitElement: unknown
): T | null {
  if (!hitElement) return null;

  const matches = targets.filter((target) => {
    if (target.disabled || !target.element) return false;
    if (target.element.isConnected === false) return false;
    return target.element === hitElement || target.element.contains(hitElement as never);
  });

  if (matches.length === 0) return null;
  if (matches.length === 1) return matches[0];

  matches.sort((a, b) => {
    const priorityDiff = (b.priority ?? 0) - (a.priority ?? 0);
    if (priorityDiff !== 0) return priorityDiff;

    const elA = a.element!;
    const elB = b.element!;
    if (elA !== elB) {
      if (elA.contains(elB as never)) return 1;
      if (elB.contains(elA as never)) return -1;
    }

    const rectA = elA.getBoundingClientRect?.();
    const rectB = elB.getBoundingClientRect?.();
    if (rectA && rectB) {
      return rectA.width * rectA.height - rectB.width * rectB.height;
    }
    return 0;
  });

  return matches[0];
}

function getTauriWindow(): ReturnType<typeof getCurrentWindow> | null {
  if (typeof window === 'undefined') return null;
  const internals = (
    globalThis as unknown as {
      __TAURI_INTERNALS__?: { metadata?: { currentWindow?: { label?: string } } };
    }
  ).__TAURI_INTERNALS__;
  if (!internals?.metadata?.currentWindow?.label) return null;
  try {
    return getCurrentWindow();
  } catch {
    return null;
  }
}

export function toLogicalViewportPoint(position: DropPosition): DropPosition {
  const dpr =
    typeof window !== 'undefined' && Number.isFinite(window.devicePixelRatio) && window.devicePixelRatio > 0
      ? window.devicePixelRatio
      : 1;
  return {
    x: position.x / dpr,
    y: position.y / dpr,
  };
}

class NativeDragDropCoordinator {
  private targets = new Map<string, NativeDropTargetRecord>();
  private unlisten: (() => void) | null = null;
  private listenerGeneration = 0;
  private activePaths: string[] = [];
  private hoveredId: string | null = null;

  register(record: NativeDropTargetRecord): () => void {
    const wasEmpty = this.targets.size === 0;
    this.targets.set(record.id, record);
    if (wasEmpty) {
      this.attach();
    }
    return () => {
      this.unregister(record.id);
    };
  }

  update(record: NativeDropTargetRecord): void {
    if (this.targets.has(record.id)) {
      this.targets.set(record.id, record);
    }
  }

  private unregister(id: string): void {
    if (this.hoveredId === id) {
      const prev = this.targets.get(id);
      prev?.onDragStateChange?.(false);
      this.hoveredId = null;
    }
    this.targets.delete(id);
    if (this.targets.size === 0) {
      this.detach();
    }
  }

  private attach(): void {
    const win = getTauriWindow();
    if (!win) return;
    const gen = ++this.listenerGeneration;

    void win
      .onDragDropEvent((event) => {
        if (gen !== this.listenerGeneration) return;
        const payload = event.payload;
        if (!payload) return;

        if (payload.type === 'enter') {
          this.activePaths = (payload.paths || []).map((p) => p.trim()).filter(Boolean);
          this.updateHovered(payload.position, this.activePaths);
        } else if (payload.type === 'over') {
          this.updateHovered(payload.position, this.activePaths);
        } else if (payload.type === 'drop') {
          const paths = (payload.paths || []).map((p) => p.trim()).filter(Boolean);
          const effectivePaths = paths.length > 0 ? paths : this.activePaths;
          const target = this.resolveTargetAt(payload.position);
          this.clearHover();
          this.activePaths = [];
          if (target && effectivePaths.length > 0) {
            target.onDrop(effectivePaths);
          }
        } else if (payload.type === 'leave') {
          this.activePaths = [];
          this.clearHover();
        }
      })
      .then((unlistenFn) => {
        if (gen !== this.listenerGeneration || this.targets.size === 0) {
          void Promise.resolve(unlistenFn()).catch(() => {});
          return;
        }
        this.unlisten = () => {
          void Promise.resolve(unlistenFn()).catch(() => {});
        };
      })
      .catch(() => {
        // Not running in an active Tauri webview or drag-drop unavailable
      });
  }

  private detach(): void {
    this.listenerGeneration += 1;
    this.activePaths = [];
    this.clearHover();
    if (this.unlisten) {
      this.unlisten();
      this.unlisten = null;
    }
  }

  private resolveTargetAt(position: DropPosition): NativeDropTargetRecord | null {
    if (typeof document === 'undefined') return null;
    const logical = toLogicalViewportPoint(position);
    const hitEl = document.elementFromPoint(logical.x, logical.y);
    return selectBestDropTarget(Array.from(this.targets.values()), hitEl);
  }

  private updateHovered(position: DropPosition, paths: string[]): void {
    const next = this.resolveTargetAt(position);
    const nextId = next?.id ?? null;
    if (nextId === this.hoveredId) return;

    if (this.hoveredId) {
      this.targets.get(this.hoveredId)?.onDragStateChange?.(false);
    }
    this.hoveredId = nextId;
    if (next) {
      next.onDragStateChange?.(true, paths);
    }
  }

  private clearHover(): void {
    if (!this.hoveredId) return;
    this.targets.get(this.hoveredId)?.onDragStateChange?.(false);
    this.hoveredId = null;
  }
}

export const nativeDragDropCoordinator = new NativeDragDropCoordinator();
