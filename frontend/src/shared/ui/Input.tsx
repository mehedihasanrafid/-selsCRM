import React from 'react';
import { cn } from '../utils/formatters';

export const TextInput: React.FC<
  React.InputHTMLAttributes<HTMLInputElement> & { label?: string; error?: string }
> = ({ label, error, className, id, ...props }) => {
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
        aria-invalid={error ? true : undefined}
        aria-describedby={error && inputId ? `${inputId}-error` : undefined}
        {...props}
      />
      {error && <p id={inputId ? `${inputId}-error` : undefined} className="text-xs text-[#DB5867] mt-1">{error}</p>}
    </div>
  );
};

export const Select: React.FC<
  React.SelectHTMLAttributes<HTMLSelectElement> & { label?: string; error?: string }
> = ({ label, error, children, className, id, ...props }) => {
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
          'w-full px-3 py-2 text-sm bg-white border border-[#DCE1EE] rounded-[5px] text-[#18213D] focus:outline-none focus:border-[#6558DC] focus:ring-1 focus:ring-[#6558DC] transition-colors cursor-pointer',
          error && 'border-[#DB5867]',
          className
        )}
        aria-invalid={error ? true : undefined}
        aria-describedby={error && selectId ? `${selectId}-error` : undefined}
        {...props}
      >
        {children}
      </select>
      {error && <p id={selectId ? `${selectId}-error` : undefined} className="text-xs text-[#DB5867] mt-1">{error}</p>}
    </div>
  );
};
