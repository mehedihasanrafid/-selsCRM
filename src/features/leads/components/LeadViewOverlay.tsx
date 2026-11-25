import React, { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';

interface OverlayProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  id: string;
  drawer?: boolean;
  children: React.ReactNode;
  footer: React.ReactNode;
}

export function LeadViewOverlay({
  open,
  onClose,
  title,
  description,
  id,
  drawer = false,
  children,
  footer,
}: OverlayProps) {
  const panel = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  close.current = onClose;

  useEffect(() => {
    if (!open) return;
    const previousFocus = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const getFocusable = () =>
      Array.from(
        panel.current?.querySelectorAll<HTMLElement>(
          'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex="0"]'
        ) || []
      ).filter((element) => element.getClientRects().length > 0);
    (
      panel.current?.querySelector<HTMLElement>('input') ||
      getFocusable()[0] ||
      panel.current
    )?.focus();

    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        close.current();
      }
      if (event.key === 'Tab') {
        const elements = getFocusable();
        const first = elements[0];
        const last = elements[elements.length - 1];
        if (!first) {
          event.preventDefault();
          return;
        }
        if (
          event.shiftKey &&
          (document.activeElement === first ||
            !panel.current?.contains(document.activeElement))
        ) {
          event.preventDefault();
          last.focus();
        } else if (
          !event.shiftKey &&
          (document.activeElement === last ||
            !panel.current?.contains(document.activeElement))
        ) {
          event.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener('keydown', handleKey);
    const media = window.matchMedia('(min-width: 768px)');
    const handleResize = () => {
      if (drawer && media.matches) close.current();
    };
    if (drawer) media.addEventListener('change', handleResize);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', handleKey);
      if (drawer) media.removeEventListener('change', handleResize);
      if (previousFocus?.isConnected) previousFocus.focus();
    };
  }, [open, drawer]);

  if (!open) return null;
  return createPortal(
    <div
      className={`fixed inset-0 z-[60] flex bg-[#18213D]/45 backdrop-blur-xs ${
        drawer ? 'justify-end' : 'items-center justify-center p-4'
      }`}
      onClick={(event) => {
        if (event.target === event.currentTarget) close.current();
      }}
    >
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby={`${id}-title`}
        aria-describedby={description ? `${id}-description` : undefined}
        tabIndex={-1}
        className={`w-full bg-white shadow-2xl flex flex-col overflow-hidden ${
          drawer
            ? 'max-w-sm h-[100dvh] border-l border-[#DCE1EE]'
            : 'max-w-md max-h-[90dvh] rounded-[8px] border border-[#DCE1EE]'
        }`}
      >
        <div className="shrink-0 flex items-start justify-between gap-3 p-5 border-b border-[#DCE1EE]">
          <div>
            <h2 id={`${id}-title`} className="font-bold text-base text-[#18213D]">
              {title}
            </h2>
            {description && (
              <p id={`${id}-description`} className="text-xs text-[#667085] mt-1">
                {description}
              </p>
            )}
          </div>
          <button
            type="button"
            aria-label={`Close ${title.toLowerCase()}`}
            onClick={() => close.current()}
            className="shrink-0 p-2 -mr-2 -mt-1 rounded text-[#667085] hover:bg-[#F0F2FA] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6558DC]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="flex-1 min-h-0 overflow-y-auto p-5">{children}</div>
        <div className="shrink-0 p-5 border-t border-[#DCE1EE] flex items-center justify-end gap-2 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
          {footer}
        </div>
      </div>
    </div>,
    document.body
  );
}
