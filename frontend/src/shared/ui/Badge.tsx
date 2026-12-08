import React from 'react';
import { cn } from '../utils/formatters';

export interface BadgeProps {
  children: React.ReactNode;
  variant?: 'primary' | 'success' | 'warning' | 'danger' | 'info' | 'neutral';
  className?: string;
  size?: 'sm' | 'md';
}

export const Badge: React.FC<BadgeProps> = ({
  children,
  variant = 'neutral',
  className,
  size = 'md',
}) => {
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
    <span
      className={cn(
        'inline-flex items-center rounded-full border',
        styles[variant],
        sizeStyles[size],
        className
      )}
    >
      {children}
    </span>
  );
};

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
