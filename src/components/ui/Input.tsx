import * as React from 'react';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, label, error, ...props }, ref) => {
    return (
      <div className="flex flex-col gap-1.5 w-full">
        {label && (
          <label className="text-[13px] font-medium text-[var(--color-dusty-lavender-300)]">
            {label}
          </label>
        )}
        <input
          ref={ref}
          className={`flex h-10 w-full rounded-[6px] border bg-[var(--color-vintage-grape-900)] px-3 py-2 text-[14px] text-[var(--color-dusty-lavender-50)] placeholder:text-[var(--color-slate-grey-500)] focus:outline-none focus:ring-2 focus:ring-[var(--color-muted-teal-500)] focus:border-transparent transition-ui disabled:cursor-not-allowed disabled:opacity-50 ${
            error 
              ? 'border-[var(--color-brown-red-500)] focus:ring-[var(--color-brown-red-500)]' 
              : 'border-[var(--color-vintage-grape-700)]/60 hover:border-[var(--color-dusty-lavender-500)]'
          } ${className || ''}`}
          {...props}
        />
        {error && (
          <span className="text-[12px] text-[var(--color-brown-red-400)]">{error}</span>
        )}
      </div>
    );
  }
);
Input.displayName = 'Input';