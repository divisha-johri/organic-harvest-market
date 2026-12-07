import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Plus, Minus, MapPin, Eye } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { formatCurrency } from '../utils/formatters';
import Rating from './Rating';
import Badge from './Badge';

/**
 * Shared morphing cart control: renders "Add" when qty is 0 (with login redirect for guests),
 * or an inline "- [qty] +" pill stepper synced live with CartContext when qty >= 1.
 */
export function CartActionButton({
  product,
  size = 'sm',
  addLabel = 'Add',
  className = '',
  onBeforeNavigate,
}) {
  const { isAuthenticated } = useAuth();
  const { items, addToCart, updateQuantity } = useCart();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const prodId = String(product._id || product.id || product.slug);
  const outOfStock = product.stock <= 0;
  const cartQty = isAuthenticated
    ? items.find((i) => i.productId === prodId)?.quantity || 0
    : 0;
  const atMaxStock = cartQty >= product.stock;

  const handleAdd = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (outOfStock) return;
    if (!isAuthenticated) {
      onBeforeNavigate?.();
      showToast('Please log in to add items to your cart', 'warning');
      navigate('/login', {
        state: {
          from: `${location.pathname}${location.search}`,
          pendingCartItem: { product, quantity: 1 },
        },
      });
      return;
    }
    addToCart(product, 1);
    showToast(`Added ${product.name} to your basket`);
  };

  const handleIncrement = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (outOfStock || atMaxStock) return;
    addToCart(product, 1);
  };

  const handleDecrement = (e) => {
    e.preventDefault();
    e.stopPropagation();
    updateQuantity(prodId, cartQty - 1);
  };

  if (outOfStock) {
    return (
      <button
        type="button"
        disabled
        onClick={(e) => e.stopPropagation()}
        className={`inline-flex items-center justify-center rounded-full font-semibold bg-bark/10 text-bark/45 dark:bg-night-elevated dark:text-night-muted/50 cursor-not-allowed ${
          size === 'md' ? 'px-5 py-2.5 text-sm' : 'px-4 py-2 text-xs'
        } ${className}`}
      >
        Sold Out
      </button>
    );
  }

  if (cartQty >= 1) {
    return (
      <div
        onClick={(e) => e.stopPropagation()}
        role="group"
        aria-label={`Quantity in basket for ${product.name}`}
        className={`gr-chip-enter inline-flex items-center justify-between rounded-full bg-terracotta text-cream dark:bg-turmeric dark:text-night-bg shadow-sm transition-all duration-200 ${
          size === 'md' ? 'px-1.5 py-1 gap-2 min-w-[136px]' : 'px-1 py-0.5 gap-1 min-w-[96px]'
        } ${className}`}
      >
        <button
          type="button"
          onClick={handleDecrement}
          aria-label={
            cartQty === 1
              ? `Remove ${product.name} from basket`
              : `Decrease quantity of ${product.name}`
          }
          className={`${
            size === 'md' ? 'w-8 h-8' : 'w-7 h-7'
          } rounded-full inline-flex items-center justify-center hover:bg-black/15 active:scale-90 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cream dark:focus-visible:ring-night-bg`}
        >
          <Minus className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
        <span
          aria-live="polite"
          className={`${
            size === 'md' ? 'text-sm min-w-[24px]' : 'text-xs min-w-[20px]'
          } text-center font-bold tabular-nums select-none`}
        >
          {cartQty}
        </span>
        <button
          type="button"
          onClick={handleIncrement}
          disabled={atMaxStock}
          title={
            atMaxStock ? `Maximum stock (${product.stock}) reached` : `Increase ${product.name}`
          }
          aria-label={`Increase quantity of ${product.name}`}
          className={`${
            size === 'md' ? 'w-8 h-8' : 'w-7 h-7'
          } rounded-full inline-flex items-center justify-center hover:bg-black/15 active:scale-90 transition disabled:opacity-45 disabled:cursor-not-allowed disabled:hover:bg-transparent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cream dark:focus-visible:ring-night-bg`}
        >
          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={handleAdd}
      className={`gr-chip-enter inline-flex items-center justify-center gap-1.5 rounded-full font-semibold transition-all duration-200 bg-terracotta text-cream hover:bg-terracotta-dark dark:bg-turmeric dark:text-night-bg dark:hover:bg-turmeric-glow shadow-sm hover:shadow active:scale-95 ${
        size === 'md' ? 'px-5 py-2.5 text-sm' : 'px-4 py-2 text-xs'
      } ${className}`}
    >
      <Plus className="w-3.5 h-3.5" aria-hidden="true" />
      <span>{addLabel}</span>
    </button>
  );
}

export default function ProductCard({ product, onQuickView }) {
  const lowStock = product.stock > 0 && product.stock <= 5;

  return (
    <div className="group rounded-3xl bg-white dark:bg-night-surface border border-bark/10 dark:border-night-border overflow-hidden shadow-card hover:shadow-card-hover hover:-translate-y-0.5 transition-all duration-300 flex flex-col">
      <div className="relative aspect-[5/4] overflow-hidden bg-linen dark:bg-night-elevated">
        <Link
          to={`/products/${product._id}`}
          className="block w-full h-full focus:outline-none"
        >
          <img
            src={product.imageUrl}
            alt={product.name}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ease-out"
            loading="lazy"
          />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/35 via-black/10 to-transparent" />
        </Link>
        <div className="pointer-events-none absolute top-3 left-3 flex flex-wrap gap-1.5">
          {product.isOrganicCertified && (
            <Badge
              variant="organic"
              className="bg-forest/80 backdrop-blur-md text-cream border border-white/25 dark:bg-night-bg/85 dark:text-night-accent dark:border-night-accent/35"
            >
              Certified Organic
            </Badge>
          )}
          {lowStock && (
            <Badge variant="warning" withLeaf={false}>
              Only {product.stock} left
            </Badge>
          )}
        </div>
        {onQuickView && (
          <button
            type="button"
            onClick={() => onQuickView(product)}
            aria-label={`Quick view ${product.name}`}
            className="absolute top-3 right-3 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-white/95 dark:bg-night-surface/95 text-forest dark:text-night-text text-xs font-semibold shadow-sm border border-bark/10 dark:border-night-border opacity-95 sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100 hover:bg-linen dark:hover:bg-night-elevated transition-all duration-200"
          >
            <Eye className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Quick view</span>
          </button>
        )}
      </div>

      <div className="p-5 flex flex-col flex-1">
        <div className="flex items-center justify-between gap-2 text-xs text-bark/70 dark:text-night-muted mb-2">
          <span className="uppercase tracking-wider font-semibold text-leaf dark:text-night-accent">
            {product.category}
          </span>
          <Rating value={product.rating} count={product.numReviews} size="sm" showValue />
        </div>

        <Link to={`/products/${product._id}`} className="block rounded-lg">
          <h3 className="font-serif text-lg font-semibold text-forest dark:text-night-text group-hover:text-terracotta dark:group-hover:text-turmeric transition-colors line-clamp-1">
            {product.name}
          </h3>
        </Link>

        <div className="mt-2 mb-3">
          <span className="inline-flex items-center gap-1.5 max-w-full px-2.5 py-1 rounded-full bg-linen/90 dark:bg-night-elevated border border-bark/10 dark:border-night-border text-xs font-medium text-bark/85 dark:text-night-muted">
            <MapPin className="w-3.5 h-3.5 text-leaf dark:text-night-accent shrink-0" />
            <span className="truncate">{product.farm?.name || 'Partner Organic Farm'}</span>
          </span>
        </div>

        <p className="text-sm text-bark/75 dark:text-night-muted line-clamp-2 mb-4 flex-1">
          {product.description}
        </p>

        <div className="flex items-center justify-between pt-3.5 border-t border-bark/10 dark:border-night-border mt-auto">
          <div>
            <span className="gr-price text-xl">{formatCurrency(product.price)}</span>
            <span className="text-xs text-bark/75 dark:text-night-muted"> / {product.unit}</span>
          </div>

          <CartActionButton product={product} size="sm" />
        </div>
      </div>
    </div>
  );
}
