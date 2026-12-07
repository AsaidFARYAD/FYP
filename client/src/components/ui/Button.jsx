// Buttons: at least 40 px tall (UI-2). Pass `to` to render a router link styled as a button.
import { Link } from 'react-router';
import { LoaderCircle } from 'lucide-react';
import { cn } from '../../utils/cn.js';

const VARIANTS = {
  primary:
    'bg-brand-700 text-white shadow-[0_8px_20px_rgb(109_40_217/0.35)] hover:bg-brand-800 hover:-translate-y-0.5 active:translate-y-0',
  secondary: 'bg-brand-100 text-brand-900 hover:bg-brand-200',
  outline: 'border border-line bg-white text-ink hover:border-brand-300 hover:bg-brand-50',
  ghost: 'text-ink-muted hover:bg-brand-50 hover:text-brand-800',
  danger: 'bg-danger-600 text-white hover:bg-danger-700',
  light: 'bg-white text-brand-900 shadow-lift hover:-translate-y-0.5',
  glass: 'glass-dark text-white hover:bg-white/15',
};

const SIZES = {
  sm: 'min-h-10 px-3.5 text-sm gap-1.5 rounded-xl',
  md: 'min-h-11 px-5 text-[0.95rem] gap-2 rounded-xl',
  lg: 'min-h-13 px-7 text-base gap-2.5 rounded-2xl',
};

export function Button({
  variant = 'primary', size = 'md', to, href, loading = false, icon: Icon, iconEnd: IconEnd,
  className, children, disabled, type = 'button', ...props
}) {
  const classes = cn(
    'inline-flex items-center justify-center font-semibold whitespace-nowrap select-none',
    'transition duration-200 ease-out disabled:opacity-60 disabled:pointer-events-none',
    VARIANTS[variant], SIZES[size], className
  );
  const content = (
    <>
      {loading ? <LoaderCircle className="size-4 animate-spin" aria-hidden /> : Icon && <Icon className="size-4.5 shrink-0" aria-hidden />}
      {children}
      {IconEnd && <IconEnd className="size-4.5 shrink-0 rtl:-scale-x-100" aria-hidden />}
    </>
  );

  // A disabled link is rendered as a disabled button, because links cannot be disabled.
  if (to && !disabled) return <Link to={to} className={classes} {...props}>{content}</Link>;
  if (href && !disabled) return <a href={href} className={classes} {...props}>{content}</a>;
  return (
    <button type={type} className={classes} disabled={disabled || loading} aria-busy={loading || undefined} {...props}>
      {content}
    </button>
  );
}
