import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { cx } from '../cx.ts';

const variants = {
  primary: 'bg-brand text-white hover:bg-brand-strong',
  secondary: 'border border-line bg-card text-ink hover:bg-paper',
  ghost: 'text-ink hover:bg-paper-deep',
  danger: 'bg-danger text-white hover:opacity-90',
} as const;

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: keyof typeof variants;
  fullWidth?: boolean;
  busy?: boolean;
};

export function Button({
  variant = 'primary',
  fullWidth = false,
  busy = false,
  className,
  children,
  disabled,
  ...props
}: ButtonProps) {
  return (
    <button
      className={cx(
        'inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-4 text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50',
        variants[variant],
        fullWidth && 'w-full',
        className,
      )}
      disabled={disabled || busy}
      aria-busy={busy || undefined}
      {...props}
    >
      {busy ? (
        <span className="size-4 animate-spin rounded-full border-2 border-current border-r-transparent" />
      ) : null}
      {children}
    </button>
  );
}

type IconButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  label: string;
  children: ReactNode;
};

export function IconButton({
  label,
  className,
  children,
  ...props
}: IconButtonProps) {
  return (
    <button
      aria-label={label}
      className={cx(
        'inline-flex size-11 items-center justify-center rounded-lg text-ink hover:bg-paper-deep',
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
}
