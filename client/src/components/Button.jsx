const VARIANT_CLASSES = {
  primary:
    'bg-terracotta text-cream hover:bg-terracotta-dark dark:bg-turmeric dark:text-night-bg dark:hover:bg-turmeric-glow shadow-card hover:shadow-card-hover focus-visible:ring-2 focus-visible:ring-terracotta-brand/70 focus-visible:ring-offset-2 dark:focus-visible:ring-turmeric/75 dark:focus-visible:ring-offset-night-bg',
  secondary:
    'border border-forest/25 bg-white text-forest hover:bg-linen dark:border-night-border dark:bg-night-elevated dark:text-night-text dark:hover:bg-night-border shadow-sm focus-visible:ring-2 focus-visible:ring-forest/40 focus-visible:ring-offset-2 dark:focus-visible:ring-night-accent/50 dark:focus-visible:ring-offset-night-bg',
  danger:
    'border border-red-200 bg-red-50 text-red-700 hover:bg-red-100 dark:border-red-800/60 dark:bg-red-950/50 dark:text-red-300 dark:hover:bg-red-900/50 focus-visible:ring-2 focus-visible:ring-red-400 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-night-bg',
  dangerSolid:
    'bg-red-600 text-white hover:bg-red-700 shadow-sm focus-visible:ring-2 focus-visible:ring-red-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-night-bg',
  ghost:
    'text-forest hover:bg-linen dark:text-night-text dark:hover:bg-night-elevated focus-visible:ring-2 focus-visible:ring-forest/40 dark:focus-visible:ring-night-accent/50',
};

const SIZE_CLASSES = {
  sm: 'px-3.5 py-2 text-xs',
  md: 'px-5 py-2.5 text-sm',
  lg: 'px-6 py-3.5 text-sm',
};

/**
 * Reusable pill button with consistent variants, focus rings, and disabled state.
 */
export default function Button({
  children,
  variant = 'primary',
  size = 'md',
  type = 'button',
  className = '',
  disabled = false,
  ...props
}) {
  const variantCls = VARIANT_CLASSES[variant] || VARIANT_CLASSES.primary;
  const sizeCls = SIZE_CLASSES[size] || SIZE_CLASSES.md;

  return (
    <button
      type={type}
      disabled={disabled}
      className={`inline-flex items-center justify-center gap-2 rounded-full font-semibold transition-all duration-200 focus:outline-none active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed ${variantCls} ${sizeCls} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
