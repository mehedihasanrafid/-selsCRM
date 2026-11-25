import React from 'react';
import { X, AlertCircle, CheckCircle2 } from 'lucide-react';
import { ToastItem } from '../../state/crm/CRMContext';
import { cn } from '../../shared/utils/formatters';

export const ToastViewport: React.FC<{
  toasts: ToastItem[];
  onDismissToast: (id: string) => void;
}> = ({ toasts, onDismissToast }) => {
  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-20 md:bottom-5 right-5 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={cn(
            'pointer-events-auto flex items-center justify-between gap-3 px-4 py-3 rounded-[6px] shadow-lg border text-xs font-medium animate-in slide-in-from-bottom-2 duration-200',
            t.type === 'success' && 'bg-white border-[#28A76A] text-[#18213D]',
            t.type === 'error' && 'bg-[#FFF5F5] border-[#DB5867] text-[#DB5867]',
            t.type === 'warning' && 'bg-[#FFFBEB] border-[#E3A02B] text-[#92400E]',
            t.type === 'info' && 'bg-white border-[#6558DC] text-[#18213D]'
          )}
        >
          <div className="flex items-center gap-2">
            {t.type === 'error' ? (
              <AlertCircle className="w-4 h-4 text-[#DB5867] shrink-0" />
            ) : (
              <CheckCircle2
                className={cn(
                  'w-4 h-4 shrink-0',
                  t.type === 'success'
                    ? 'text-[#28A76A]'
                    : t.type === 'warning'
                    ? 'text-[#D97706]'
                    : 'text-[#6558DC]'
                )}
              />
            )}
            <span>{t.message}</span>
          </div>
          <button
            onClick={() => onDismissToast(t.id)}
            className="text-[#667085] hover:text-[#18213D] cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
};
