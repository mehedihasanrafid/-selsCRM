import React from 'react';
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
  if (!isOpen) return null;

  const maxWidths = {
    sm: 'max-w-sm',
    md: 'max-w-md',
    lg: 'max-w-lg',
    xl: 'max-w-xl',
    '2xl': 'max-w-2xl',
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#18213D]/50 backdrop-blur-xs animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        className={cn(
          'bg-white rounded-[8px] shadow-xl w-full border border-[#DCE1EE] overflow-hidden flex flex-col max-h-[90vh]',
          maxWidths[maxWidth]
        )}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#DCE1EE]">
          <div>
            <h3 className="text-base font-semibold text-[#18213D]">{title}</h3>
            {description && <p className="text-xs text-[#667085] mt-0.5">{description}</p>}
          </div>
          <button
            onClick={onClose}
            className="text-[#667085] hover:text-[#18213D] p-1 rounded hover:bg-[#F0F2FA] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-5 overflow-y-auto flex-1">{children}</div>
      </div>
    </div>
  );
};
