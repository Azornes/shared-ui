import React from 'react';
import { AlertTriangle, RotateCw, RefreshCw, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { isChunkLoadError } from '../utils/lazyWithRetry.ts';
import { CopyButton } from './CopyButton.tsx';
import { logger } from '../services/logger.ts';

export interface AppErrorBoundaryProps {
  children: React.ReactNode;
  variant?: 'fullscreen' | 'embedded' | 'silent';
  resetKey?: string | number;
  appTitle?: string;
}

interface AppErrorBoundaryState {
  error: Error | null;
  componentStack: string | null;
  prevResetKey: string | number | undefined;
}

interface ErrorFallbackViewProps {
  error: Error;
  componentStack: string | null;
  variant: 'fullscreen' | 'embedded';
  appTitle?: string;
  onRetry: () => void;
}

function closeTauriWindowSafely() {
  if (typeof window === 'undefined') return;
  const internals = (globalThis as unknown as {
    __TAURI_INTERNALS__?: { metadata?: { currentWindow?: { label?: string } } };
  }).__TAURI_INTERNALS__;
  if (!internals?.metadata?.currentWindow?.label) return;
  void import('@tauri-apps/api/window')
    .then(({ getCurrentWindow }) => getCurrentWindow().close())
    .catch(() => {});
}

function ErrorFallbackView({
  error,
  componentStack,
  variant,
  appTitle,
  onRetry,
}: ErrorFallbackViewProps) {
  const { t } = useTranslation();

  const chunkError = isChunkLoadError(error);
  const detailsText = [
    `${error.name}: ${error.message}`,
    error.stack ? `\n${error.stack}` : '',
    componentStack ? `\nComponent stack:${componentStack}` : '',
  ]
    .filter(Boolean)
    .join('\n');

  const handleReload = () => {
    window.location.reload();
  };

  const handleRetryOrReload = () => {
    if (chunkError) {
      handleReload();
      return;
    }
    onRetry();
  };

  return (
    <div
      className={
        variant === 'fullscreen'
          ? 'w-full h-screen flex flex-col bg-[var(--bg,#191918)] text-[var(--fg,#e8e6dd)] select-none overflow-hidden'
          : 'flex-1 w-full h-full flex flex-col items-center justify-center p-6 bg-[var(--bg,#191918)] text-[var(--fg,#e8e6dd)] overflow-auto'
      }
    >
      {variant === 'fullscreen' && (
        <div
          data-tauri-drag-region
          className="h-9 shrink-0 flex items-center justify-between px-3 border-b border-[var(--border,#3f3e3a)] bg-[var(--topbar-bg,#2c2c2a)]"
        >
          <span
            data-tauri-drag-region
            className="text-[12px] font-semibold tracking-wide text-[var(--fg-heading,#faf9f5)]"
          >
            {appTitle || t('nav.brandTitle', 'App')}
          </span>
          <button
            type="button"
            onClick={closeTauriWindowSafely}
            className="w-7 h-7 rounded flex items-center justify-center text-[var(--fg-dim,#a3a094)] hover:text-[var(--fg-heading,#faf9f5)] hover:bg-[var(--panel-hover,#383836)] transition-colors cursor-pointer"
            title={t('errorBoundary.closeWindow', 'Close window')}
          >
            <X size={14} />
          </button>
        </div>
      )}

      <div className="flex-1 flex items-center justify-center p-6 w-full">
        <div className="w-full max-w-lg rounded-xl border border-[var(--border-strong,#52504a)] bg-[var(--panel,#30302e)] p-6 shadow-xl">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-lg bg-red-500/15 border border-red-500/30 text-red-400 flex items-center justify-center shrink-0">
              <AlertTriangle size={20} />
            </div>
            <div className="min-w-0 flex-1">
              <h2 className="text-[14px] font-semibold text-[var(--fg-heading,#faf9f5)]">
                {t('errorBoundary.title', 'Something went wrong while loading the interface')}
              </h2>
              <p className="text-[12px] text-[var(--fg-dim,#a3a094)] mt-1 leading-relaxed">
                {chunkError
                  ? t(
                      'errorBoundary.chunkSubtitle',
                      'A required UI module failed to load. This can happen if the dev server restarted or a cached file became stale.'
                    )
                  : t(
                      'errorBoundary.runtimeSubtitle',
                      'An unexpected interface error occurred. You can retry rendering or reload the application window.'
                    )}
              </p>
            </div>
          </div>

          <div className="mt-4">
            <div className="text-[11px] font-medium text-[var(--fg-dim,#a3a094)] mb-1.5">
              {t('errorBoundary.technicalDetails', 'Technical details')}
            </div>
            <pre className="max-h-36 overflow-auto rounded-lg border border-[var(--border,#3f3e3a)] bg-[var(--bg,#191918)] p-3 text-[11px] font-mono text-red-300 whitespace-pre-wrap break-all select-text">
              {error.message || String(error)}
            </pre>
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleRetryOrReload}
              className="px-3.5 py-2 rounded-lg text-[12px] font-medium bg-[var(--accent,#d97757)] hover:bg-[var(--accent-hover,#e28a6d)] text-white flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <RotateCw size={14} />
              <span>{t('errorBoundary.retry', 'Retry')}</span>
            </button>

            {!chunkError && (
              <button
                type="button"
                onClick={handleReload}
                className="px-3.5 py-2 rounded-lg text-[12px] font-medium border border-[var(--border-strong,#52504a)] bg-[var(--control-bg,#3a3935)] hover:bg-[var(--panel-hover,#383836)] text-[var(--fg,#e8e6dd)] flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <RefreshCw size={14} />
                <span>{t('errorBoundary.reloadApp', 'Reload Application')}</span>
              </button>
            )}

            <CopyButton
              text={detailsText}
              size={14}
              label={t('errorBoundary.copyDetails', 'Copy Error Details')}
              copiedLabel={t('errorBoundary.copied', 'Copied')}
              title={t('errorBoundary.copyDetails', 'Copy Error Details')}
              copiedTitle={t('errorBoundary.copied', 'Copied')}
              className="px-3 py-2 rounded-lg text-[12px] font-medium border border-[var(--border,#3f3e3a)] bg-[var(--bg,#191918)] hover:bg-[var(--panel-hover,#383836)] text-[var(--fg-dim,#a3a094)] hover:text-[var(--fg,#e8e6dd)] flex items-center gap-1.5 transition-colors cursor-pointer ms-auto"
            />
          </div>
        </div>
      </div>
    </div>
  );
}

export class AppErrorBoundary extends React.Component<AppErrorBoundaryProps, AppErrorBoundaryState> {
  constructor(props: AppErrorBoundaryProps) {
    super(props);
    this.state = { error: null, componentStack: null, prevResetKey: props.resetKey };
  }

  static getDerivedStateFromProps(
    props: AppErrorBoundaryProps,
    state: AppErrorBoundaryState
  ): Partial<AppErrorBoundaryState> | null {
    if (props.resetKey !== state.prevResetKey) {
      return {
        error: null,
        componentStack: null,
        prevResetKey: props.resetKey,
      };
    }
    return null;
  }

  static getDerivedStateFromError(error: Error): Partial<AppErrorBoundaryState> {
    return { error };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    this.setState({ componentStack: info.componentStack || null });
    logger.error('ErrorBoundary', error.message, {
      stack: error.stack,
      componentStack: info.componentStack,
    });
    if (typeof window !== 'undefined') {
      const logStage = (window as unknown as { __logStage?: (s: string, d?: string) => void }).__logStage;
      logStage?.('ERROR_BOUNDARY_CAUGHT', `${error.name}: ${error.message}`);
    }
  }

  private handleRetry = (): void => {
    this.setState({ error: null, componentStack: null });
  };

  render(): React.ReactNode {
    if (this.state.error) {
      if (this.props.variant === 'silent') {
        return null;
      }
      return (
        <ErrorFallbackView
          error={this.state.error}
          componentStack={this.state.componentStack}
          variant={this.props.variant ?? 'fullscreen'}
          appTitle={this.props.appTitle}
          onRetry={this.handleRetry}
        />
      );
    }

    return this.props.children;
  }
}
