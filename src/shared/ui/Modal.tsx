import React, {useEffect, useId, useRef} from 'react';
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
  const panel = useRef<HTMLDivElement>(null);
  const titleId = useId();
  useEffect(()=>{
    if(!isOpen)return;
    const previous=document.activeElement as HTMLElement | null;
    const focusables=()=>Array.from(panel.current?.querySelectorAll<HTMLElement>('button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),a[href],[tabindex="0"]')||[]);
    const timer=window.setTimeout(()=>focusables()[0]?.focus(),0);
    const key=(event:KeyboardEvent)=>{
      if(event.key==='Escape'){event.preventDefault();onClose();}
      if(event.key==='Tab'){const elements=focusables(),first=elements[0],last=elements[elements.length-1];if(!first){event.preventDefault();return;}if(event.shiftKey&&document.activeElement===first){event.preventDefault();last.focus();}else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus();}}
    };
    document.addEventListener('keydown',key);
    const overflow=document.body.style.overflow;document.body.style.overflow='hidden';
    return ()=>{window.clearTimeout(timer);document.removeEventListener('keydown',key);document.body.style.overflow=overflow;previous?.focus();};
  },[isOpen]);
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
      <div ref={panel} role="dialog" aria-modal="true" aria-labelledby={titleId}
        className={cn(
          'bg-white rounded-[8px] shadow-xl w-full border border-[#DCE1EE] overflow-hidden flex flex-col max-h-[90vh]',
          maxWidths[maxWidth]
        )}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#DCE1EE]">
          <div>
            <h3 id={titleId} className="text-base font-semibold text-[#18213D]">{title}</h3>
            {description && <p className="text-xs text-[#667085] mt-0.5">{description}</p>}
          </div>
          <button
            aria-label="Close dialog" onClick={onClose}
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
