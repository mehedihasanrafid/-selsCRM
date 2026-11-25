import React from 'react';
import { cn } from '../utils/formatters';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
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
  const baseStyles =
    'inline-flex items-center justify-center font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-[#6558DC]/40 disabled:opacity-50 disabled:cursor-not-allowed rounded-[5px] gap-1.5 cursor-pointer';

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

export const IconButton: React.FC<
  React.ButtonHTMLAttributes<HTMLButtonElement> & { size?: 'sm' | 'md' | 'lg' }
> = ({ children, className, size = 'md', ...props }) => {
  const sizes = {
    sm: 'w-7 h-7 text-xs',
    md: 'w-9 h-9 text-sm',
    lg: 'w-10 h-10 text-base',
  };
  return (
    <button
      className={cn(
        'inline-flex items-center justify-center rounded-[5px] text-[#667085] hover:text-[#18213D] hover:bg-[#F0F2FA] transition-colors focus:outline-none focus:ring-2 focus:ring-[#6558DC]/40 cursor-pointer',
        sizes[size],
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
};
