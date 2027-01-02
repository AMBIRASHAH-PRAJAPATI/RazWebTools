import { useEffect, useRef, type ReactNode } from 'react';
import { RotateCcw, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useIsMobile } from '@/lib/useIsMobile';

export interface LiveCustomizeLayoutProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  controlsId: string;
  preview: ReactNode;
  controls: ReactNode;
  children?: ReactNode;
  onReset?: () => void;
  showReset?: boolean;
  mobilePreviewClassName?: string;
}

/**
 * Shared live-preview editor layout for visual tools where users must judge
 * changes while tweaking controls:
 * - Desktop/tablet (`>= 768px`): side-by-side sticky preview + right inspector.
 * - Mobile (`< 768px`): instant split-screen editor with crisp pinned preview
 *   on top and scrollable controls underneath (no blurred scrim hiding the image).
 */
export function LiveCustomizeLayout({
  open,
  onOpenChange,
  title,
  controlsId,
  preview,
  controls,
  children,
  onReset,
  showReset = false,
  mobilePreviewClassName = '',
}: LiveCustomizeLayoutProps) {
  const isMobile = useIsMobile();
  const showMobileEditor = isMobile && open;
  const mobileDialogRef = useRef<HTMLDivElement | null>(null);
  const doneBtnRef = useRef<HTMLButtonElement | null>(null);
  const savedTriggerRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!showMobileEditor) return;
    savedTriggerRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const raf = window.requestAnimationFrame(() => {
      doneBtnRef.current?.focus();
    });
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onOpenChange(false);
        return;
      }
      if (e.key === 'Tab' && mobileDialogRef.current) {
        const focusables = mobileDialogRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        const active = document.activeElement as HTMLElement | null;
        if (!active || !mobileDialogRef.current.contains(active)) {
          e.preventDefault();
          (e.shiftKey ? last : first).focus();
        } else if (e.shiftKey && active === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && active === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.cancelAnimationFrame(raf);
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
      savedTriggerRef.current?.focus?.();
    };
  }, [showMobileEditor, onOpenChange]);

  return (
    <>
      <div
        inert={showMobileEditor || undefined}
        aria-hidden={showMobileEditor || undefined}
        className={!isMobile && open ? 'flex flex-col md:flex-row md:items-stretch' : 'block'}
      >
        <div
          className={`min-w-0 flex-1 ${
            !isMobile && open ? 'md:sticky md:top-20 md:self-start' : ''
          }`}
        >
          <div className="p-4 sm:p-5 space-y-4">
            {!showMobileEditor && preview}
            {children}
          </div>
        </div>

        {!isMobile && open && (
          <aside
            id={controlsId}
            aria-label={title}
            className="w-full md:w-[300px] lg:w-[340px] shrink-0 border-t md:border-t-0 md:border-l border-border-subtle bg-surface-subtle/30 p-4 sm:p-5 space-y-4 md:rounded-br-xl"
          >
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-border-subtle">
              <span className="text-xs font-semibold text-foreground">{title}</span>
              <div className="flex items-center gap-1">
                {showReset && onReset && (
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={onReset}
                    className="h-8 px-2 text-xs text-muted-foreground hover:text-foreground"
                  >
                    <RotateCcw className="size-3.5" />
                    Reset
                  </Button>
                )}
                <button
                  type="button"
                  aria-label={`Close ${title.toLowerCase()}`}
                  onClick={() => onOpenChange(false)}
                  className="inline-flex size-8 items-center justify-center rounded-md text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors cursor-pointer"
                >
                  <X className="size-4" />
                </button>
              </div>
            </div>

            {controls}
          </aside>
        )}
      </div>

      {showMobileEditor && (
        <div
          ref={mobileDialogRef}
          id={controlsId}
          role="dialog"
          aria-modal="true"
          aria-label={title}
          className="fixed inset-0 z-50 flex flex-col bg-background animate-rb-fade-in"
        >
          <div className="flex items-center justify-between gap-2 border-b border-border-subtle bg-card px-4 py-2.5 shrink-0">
            <span className="font-display text-sm font-bold text-foreground truncate">
              {title}
            </span>
            <div className="flex items-center gap-1.5 shrink-0">
              {showReset && onReset && (
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={onReset}
                  className="h-9 px-2.5 text-xs text-muted-foreground hover:text-foreground"
                >
                  <RotateCcw className="size-3.5" />
                  Reset
                </Button>
              )}
              <Button
                ref={doneBtnRef}
                type="button"
                size="sm"
                onClick={() => onOpenChange(false)}
                className="h-9 px-3.5 text-xs"
              >
                Done
              </Button>
            </div>
          </div>

          <div
            className={`shrink-0 border-b border-border-subtle bg-surface-subtle px-4 py-3 flex justify-center overflow-hidden max-h-[38dvh] ${mobilePreviewClassName}`}
          >
            {preview}
          </div>

          <div className="flex-1 overflow-y-auto px-4 py-4 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
            {controls}
          </div>
        </div>
      )}
    </>
  );
}
