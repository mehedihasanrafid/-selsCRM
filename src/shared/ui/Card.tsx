import React from 'react';
import { cn } from '../utils/formatters';

export const Card: React.FC<
  React.HTMLAttributes<HTMLDivElement> & { noPadding?: boolean }
> = ({ children, className, noPadding, ...props }) => {
  return (
    <div
      className={cn(
        'bg-white border border-[#DCE1EE] rounded-[6px] shadow-xs',
        !noPadding && 'p-5',
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
};
