const VARIANT_CLASSES = {
  primary: 'bg-forest text-cream hover:bg-forest-light shadow-sm',
  secondary: 'border border-forest/25 bg-white text-forest hover:bg-linen',
  danger: 'border border-red-200 bg-red-50 text-red-700 hover:bg-red-100',
  dangerSolid: 'bg-red-600 text-white hover:bg-red-700 shadow-sm',
  ghost: 'text-forest hover:bg-linen',
};

const SIZE_CLASSES = {
  sm: 'px-3.5 py-2 text-xs',
  md: 'px-5 py-2.5 text-sm',
  lg: 'px-6 py-3.5 text-sm',
};

/**
 * Reusable pill button with consistent variants and disabled state.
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
      className={`inline-flex items-center justify-center gap-2 rounded-full font-semibold transition active:scale-[0.99] disabled:opacity-50 disabled:cursor-not-allowed ${variantCls} ${sizeCls} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
