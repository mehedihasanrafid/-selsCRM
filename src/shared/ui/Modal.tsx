import React, { useEffect, useId, useRef } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { cn } from '../utils/formatters';

export const Modal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: React.ReactNode;
  maxWidth?: 'sm' | 'md' | 'lg' | 'xl' | '2xl';
}> = ({ isOpen, onClose, title, description, children, maxWidth = 'md' }) => {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useEffect(() => {
    const node = dialog.current;
    if (!isOpen || !node) return;
    node.showModal();
    return () => node.close();
  }, [isOpen]);
  if (!isOpen) return null;
  const widths = {
    sm: 'max-w-sm',
    md: 'max-w-md',
    lg: 'max-w-lg',
    xl: 'max-w-xl',
    '2xl': 'max-w-2xl',
  };
  return createPortal(
    <dialog
      ref={dialog}
      aria-labelledby={titleId}
      onKeyDownCapture={(e) => {
        if (e.key === 'Escape') {
          e.preventDefault();
          e.stopPropagation();
          onClose();
        }
      }}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      className={cn(
        'crm-dialog bg-white rounded-[8px] shadow-xl border border-[#DCE1EE]',
        widths[maxWidth],
      )}
      onClick={(e) => {
        if (e.target === dialog.current) {
          const bounds = dialog.current.getBoundingClientRect();
          if (
            e.clientX < bounds.left ||
            e.clientX > bounds.right ||
            e.clientY < bounds.top ||
            e.clientY > bounds.bottom
          )
            onClose();
        }
      }}
    >
      <div className="flex items-center justify-between px-5 py-4 border-b border-[#DCE1EE]">
        <div>
          <h2 id={titleId} className="text-base font-semibold text-[#18213D]">
            {title}
          </h2>
          {description && (
            <p className="text-xs text-[#667085] mt-1">{description}</p>
          )}
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label={'Close ' + title}
          className="p-1.5 rounded-[5px] text-[#667085] hover:text-[#18213D] hover:bg-[#F0F2FA] dark:hover:bg-slate-700 transition-colors cursor-pointer"
        >
          <X size={18} />
        </button>
      </div>
      <div className="p-5 overflow-y-auto">{children}</div>
    </dialog>,
    document.body,
  );
};
