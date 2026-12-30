import type { ButtonHTMLAttributes } from 'react';
import { cn } from '@/lib/cn';

type Variant = 'primary' | 'ghost';
type Size = 'md' | 'lg';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
}

const base =
  'inline-flex items-center justify-center gap-2.5 font-display font-semibold tracking-wide rounded-full transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-turq-400/70 disabled:opacity-60';
const sizes: Record<Size, string> = {
  md: 'px-6 py-3 text-sm',
  lg: 'px-8 py-4 text-base',
};
const variants: Record<Variant, string> = {
  primary:
    'bg-space-500 text-pearl-100 shadow-[0_0_28px_rgba(124,58,237,0.45)] hover:bg-space-400 hover:shadow-[0_0_38px_rgba(139,92,246,0.55)] active:scale-[0.98]',
  ghost:
    'border border-lav-300/30 text-lav-200 bg-white/[0.03] backdrop-blur hover:border-turq-400/60 hover:text-turq-300 active:scale-[0.98]',
};

export function Button({ variant = 'primary', size = 'md', className, ...props }: ButtonProps) {
  return <button className={cn(base, sizes[size], variants[variant], className)} {...props} />;
}
