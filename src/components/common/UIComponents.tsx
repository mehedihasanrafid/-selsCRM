import React from 'react';
import { cn } from '../../utils/formatters';
import { X } from 'lucide-react';

// --- BUTTON ---
interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'danger' | 'ghost' | 'success';
  size?: 'sm' | 'md' | 'lg';
  icon?: React.ReactNode;
}

export const Button: React.FC<ButtonProps> = ({
  children,
  variant = 'primary',
  size = 'md',
  icon,
  className,
  disabled,
  ...props
}) => {
  const baseStyles = 'inline-flex items-center justify-center font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-[#6558DC]/40 disabled:opacity-50 disabled:cursor-not-allowed rounded-[5px] gap-1.5';
  
  const sizeStyles = {
    sm: 'text-xs px-2.5 py-1.5 h-8',
    md: 'text-sm px-3.5 py-2 h-9',
    lg: 'text-base px-5 py-2.5 h-11',
  };

  const variantStyles = {
    primary: 'bg-[#6558DC] text-white hover:bg-[#5649CB] active:bg-[#4b3eb8]',
    secondary: 'bg-[#F0F2FA] text-[#18213D] hover:bg-[#E4E8F4]',
    outline: 'border border-[#DCE1EE] bg-white text-[#18213D] hover:bg-[#F6F7FC]',
    danger: 'bg-[#DB5867] text-white hover:bg-[#c94655]',
    ghost: 'text-[#667085] hover:text-[#18213D] hover:bg-[#F0F2FA]',
    success: 'bg-[#28A76A] text-white hover:bg-[#228e5a]',
  };

  return (
    <button
      className={cn(baseStyles, sizeStyles[size], variantStyles[variant], className)}
      disabled={disabled}
      {...props}
    >
      {icon && <span className="inline-flex shrink-0">{icon}</span>}
      {children}
    </button>
  );
};

// --- ICON BUTTON ---
export const IconButton: React.FC<React.ButtonHTMLAttributes<HTMLButtonElement> & { size?: 'sm' | 'md' | 'lg' }> = ({
  children,
  className,
  size = 'md',
  ...props
}) => {
  const sizes = {
    sm: 'w-7 h-7 text-xs',
    md: 'w-9 h-9 text-sm',
    lg: 'w-10 h-10 text-base',
  };
  return (
    <button
      className={cn(
        'inline-flex items-center justify-center rounded-[5px] text-[#667085] hover:text-[#18213D] hover:bg-[#F0F2FA] transition-colors focus:outline-none focus:ring-2 focus:ring-[#6558DC]/40',
        sizes[size],
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
};

// --- BADGE ---
export interface BadgeProps {
  children: React.ReactNode;
  variant?: 'primary' | 'success' | 'warning' | 'danger' | 'info' | 'neutral';
  className?: string;
  size?: 'sm' | 'md';
}

export const Badge: React.FC<BadgeProps> = ({ children, variant = 'neutral', className, size = 'md' }) => {
  const styles = {
    primary: 'bg-[#6558DC]/10 text-[#6558DC] border-[#6558DC]/20',
    success: 'bg-[#28A76A]/10 text-[#28A76A] border-[#28A76A]/20',
    warning: 'bg-[#E3A02B]/10 text-[#D97706] border-[#E3A02B]/20',
    danger: 'bg-[#DB5867]/10 text-[#DB5867] border-[#DB5867]/20',
    info: 'bg-[#3B82F6]/10 text-[#2563EB] border-[#3B82F6]/20',
    neutral: 'bg-[#F0F2FA] text-[#667085] border-[#DCE1EE]',
  };
  const sizeStyles = {
    sm: 'px-1.5 py-0.5 text-[11px] font-medium leading-none',
    md: 'px-2.5 py-1 text-xs font-medium leading-none',
  };

  return (
    <span className={cn('inline-flex items-center rounded-full border', styles[variant], sizeStyles[size], className)}>
      {children}
    </span>
  );
};

// --- CARD / PANEL ---
export const Card: React.FC<React.HTMLAttributes<HTMLDivElement> & { noPadding?: boolean }> = ({
  children,
  className,
  noPadding,
  ...props
}) => {
  return (
    <div
      className={cn(
        'bg-white border border-[#DCE1EE] rounded-[6px] shadow-sm',
        !noPadding && 'p-5',
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
};

// --- INPUT ---
export const TextInput: React.FC<React.InputHTMLAttributes<HTMLInputElement> & { label?: string; error?: string }> = ({
  label,
  error,
  className,
  id,
  ...props
}) => {
  const inputId = id || (label ? label.toLowerCase().replace(/\s+/g, '-') : undefined);
  return (
    <div className="w-full">
      {label && (
        <label htmlFor={inputId} className="block text-xs font-semibold text-[#18213D] mb-1.5">
          {label}
        </label>
      )}
      <input
        id={inputId}
        className={cn(
          'w-full px-3 py-2 text-sm bg-white border border-[#DCE1EE] rounded-[5px] text-[#18213D] placeholder-[#667085] focus:outline-none focus:border-[#6558DC] focus:ring-1 focus:ring-[#6558DC] transition-colors disabled:bg-[#F6F7FC] disabled:cursor-not-allowed',
          error && 'border-[#DB5867] focus:border-[#DB5867] focus:ring-[#DB5867]',
          className
        )}
        {...props}
      />
      {error && <p className="text-xs text-[#DB5867] mt-1">{error}</p>}
    </div>
  );
};

// --- SELECT ---
export const Select: React.FC<React.SelectHTMLAttributes<HTMLSelectElement> & { label?: string; error?: string }> = ({
  label,
  error,
  children,
  className,
  id,
  ...props
}) => {
  const selectId = id || (label ? label.toLowerCase().replace(/\s+/g, '-') : undefined);
  return (
    <div className="w-full">
      {label && (
        <label htmlFor={selectId} className="block text-xs font-semibold text-[#18213D] mb-1.5">
          {label}
        </label>
      )}
      <select
        id={selectId}
        className={cn(
          'w-full px-3 py-2 text-sm bg-white border border-[#DCE1EE] rounded-[5px] text-[#18213D] focus:outline-none focus:border-[#6558DC] focus:ring-1 focus:ring-[#6558DC] transition-colors appearance-none cursor-pointer',
          error && 'border-[#DB5867]',
          className
        )}
        {...props}
      >
        {children}
      </select>
      {error && <p className="text-xs text-[#DB5867] mt-1">{error}</p>}
    </div>
  );
};

// --- MODAL / DIALOG ---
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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#18213D]/50 backdrop-blur-xs animate-in fade-in duration-150">
      <div
        className={cn(
          'bg-white rounded-[8px] shadow-xl w-full border border-[#DCE1EE] overflow-hidden flex flex-col max-h-[90vh]',
          maxWidths[maxWidth]
        )}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#DCE1EE]">
          <div>
            <h3 className="text-base font-semibold text-[#18213D]">{title}</h3>
            {description && <p className="text-xs text-[#667085] mt-0.5">{description}</p>}
          </div>
          <button
            onClick={onClose}
            className="text-[#667085] hover:text-[#18213D] p-1 rounded hover:bg-[#F0F2FA] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-5 overflow-y-auto flex-1">{children}</div>
      </div>
    </div>
  );
};

// --- LEAD STATUS BADGE COMPONENT ---
export const LeadStatusBadge: React.FC<{ status: string }> = ({ status }) => {
  switch (status) {
    case 'Qualified':
      return <Badge variant="success">Qualified</Badge>;
    case 'Contacted':
      return <Badge variant="info">Contacted</Badge>;
    case 'New':
      return <Badge variant="primary">New</Badge>;
    case 'Unqualified':
      return <Badge variant="danger">Unqualified</Badge>;
    default:
      return <Badge variant="neutral">{status}</Badge>;
  }
};
