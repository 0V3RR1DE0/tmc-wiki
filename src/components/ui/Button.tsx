import * as React from 'react';
import { cn } from '@/lib/utils'; // Assuming standard cn utility, or fallback to standard classes

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'primary', size = 'md', ...props }, ref) => {
    const baseStyles = 'inline-flex items-center justify-center rounded-[6px] font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-[var(--color-muted-teal-500)] disabled:opacity-50 disabled:pointer-events-none transition-ui';
    
    const variants = {
      primary: 'bg-[var(--color-muted-teal-600)] text-[var(--color-muted-teal-50)] hover:bg-[var(--color-muted-teal-500)]',
      secondary: 'bg-[var(--color-dusty-lavender-800)] text-[var(--color-dusty-lavender-50)] border border-[var(--color-vintage-grape-700)] hover:border-[var(--color-dusty-lavender-500)] hover:bg-[var(--color-vintage-grape-800)]',
      danger: 'bg-[var(--color-brown-red-600)] text-[var(--color-brown-red-50)] hover:bg-[var(--color-brown-red-500)]',
      ghost: 'bg-transparent text-[var(--color-dusty-lavender-300)] hover:text-[var(--color-dusty-lavender-50)] hover:bg-[var(--color-vintage-grape-800)]',
    };

    const sizes = {
      sm: 'h-8 px-3 text-[13px]',
      md: 'h-10 px-4 text-[15px]',
      lg: 'h-12 px-6 text-[16px]',
    };

    return (
      <button
        ref={ref}
        className={`${baseStyles} ${variants[variant]} ${sizes[size]} ${className || ''}`}
        {...props}
      />
    );
  }
);
Button.displayName = 'Button';