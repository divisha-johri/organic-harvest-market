import { Link, useNavigate } from 'react-router-dom';
import { Trash2, Minus, Plus, ArrowRight, ShoppingBasket } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { formatCurrency } from '../utils/formatters';
import EmptyState from '../components/EmptyState';
import { AnimatedCurrency, CheckoutStepper } from '../components/Badge';

export default function CartPage() {
  const {
    items,
    subtotal,
    shippingEstimate,
    taxEstimate,
    totalEstimate,
    updateQuantity,
    removeFromCart,
  } = useCart();
  const navigate = useNavigate();

  if (items.length === 0) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-14">
        <EmptyState
          illustration="cart"
          title="Your harvest basket is empty"
          description="Explore freshly picked vegetables, orchard fruits, herbs, and pasture staples from our local partner farms."
          actionLabel="Browse Harvest Market"
          actionTo="/shop"
        />
      </div>
    );
  }

  const remainingForFreeShipping = Math.max(0, 50 - subtotal);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <CheckoutStepper activeStep={0} />
      <div className="flex items-center gap-2.5 mb-8">
        <ShoppingBasket className="w-7 h-7 text-forest dark:text-night-accent" />
        <h1 className="font-serif text-3xl font-bold text-forest dark:text-night-text">
          Your Harvest Basket
        </h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        <div className="lg:col-span-2 space-y-4">
          {items.map((item) => (
            <div
              key={item.productId}
              className="rounded-2xl bg-white dark:bg-night-surface border border-bark/10 dark:border-night-border p-4 flex flex-col sm:flex-row items-start sm:items-center gap-4 shadow-sm"
            >
              <img
                src={item.imageUrl}
                alt={item.name}
                className="w-24 h-20 rounded-xl object-cover bg-linen dark:bg-night-elevated shrink-0"
              />
              <div className="flex-1 min-w-0">
                <Link
                  to={`/products/${item.productId}`}
                  className="font-serif text-lg font-semibold text-forest dark:text-night-text hover:underline block truncate"
                >
                  {item.name}
                </Link>
                <p className="text-xs text-bark/75 dark:text-night-muted mb-1">
                  From {item.farmName}
                </p>
                <p className="gr-price text-sm">
                  {formatCurrency(item.price)}{' '}
                  <span className="font-normal text-bark/75 dark:text-night-muted">/ {item.unit}</span>
                </p>
              </div>

              <div className="flex items-center gap-3 self-end sm:self-center">
                <div className="inline-flex items-center rounded-full border border-bark/15 dark:border-night-border bg-cream dark:bg-night-elevated px-1.5 py-0.5">
                  <button
                    type="button"
                    onClick={() => updateQuantity(item.productId, item.quantity - 1)}
                    className="p-1.5 rounded-full hover:bg-linen dark:hover:bg-night-border"
                    aria-label="Decrease quantity"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="w-8 text-center text-sm font-semibold">{item.quantity}</span>
                  <button
                    type="button"
                    onClick={() => updateQuantity(item.productId, item.quantity + 1)}
                    disabled={item.quantity >= item.stock}
                    className="p-1.5 rounded-full hover:bg-linen dark:hover:bg-night-border disabled:opacity-40"
                    aria-label="Increase quantity"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="w-20 text-right font-bold text-forest dark:text-night-text">
                  {formatCurrency(item.price * item.quantity)}
                </div>

                <button
                  type="button"
                  onClick={() => removeFromCart(item.productId)}
                  className="p-2 text-bark/70 hover:text-red-600 rounded-full hover:bg-red-50 dark:text-night-muted dark:hover:text-red-300 dark:hover:bg-red-950/40 transition"
                  aria-label="Remove item"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Summary Card */}
        <div className="rounded-3xl bg-white dark:bg-night-surface border border-bark/10 dark:border-night-border p-6 shadow-sm space-y-4">
          <h2 className="font-serif text-xl font-bold text-forest dark:text-night-text">
            Order Summary
          </h2>

          {remainingForFreeShipping > 0 ? (
            <div className="rounded-xl bg-sage-soft/60 dark:bg-emerald-950/60 px-3.5 py-2.5 text-xs text-forest dark:text-night-accent font-medium">
              Add <strong>{formatCurrency(remainingForFreeShipping)}</strong> more for free farm delivery!
            </div>
          ) : (
            <div className="rounded-xl bg-sage-soft dark:bg-emerald-950/70 px-3.5 py-2.5 text-xs text-forest dark:text-night-accent font-semibold">
              You unlocked FREE farm-direct delivery!
            </div>
          )}

          <div className="space-y-2.5 text-sm pt-1">
            <div className="flex justify-between text-bark/75 dark:text-night-muted">
              <span>Produce Subtotal</span>
              <span>{formatCurrency(subtotal)}</span>
            </div>
            <div className="flex justify-between text-bark/75 dark:text-night-muted">
              <span>Farm Delivery</span>
              <span>{shippingEstimate === 0 ? 'Free' : formatCurrency(shippingEstimate)}</span>
            </div>
            <div className="flex justify-between text-bark/75 dark:text-night-muted">
              <span>Estimated Tax (8%)</span>
              <span>{formatCurrency(taxEstimate)}</span>
            </div>
            <div className="border-t border-bark/10 dark:border-night-border pt-3 flex justify-between text-base font-bold text-forest dark:text-night-text">
              <span>Estimated Total</span>
              <AnimatedCurrency
                value={totalEstimate}
                formatter={formatCurrency}
                className="gr-price text-lg"
              />
            </div>
          </div>

          <button
            type="button"
            onClick={() => navigate('/checkout')}
            className="w-full inline-flex items-center justify-center gap-2 py-3.5 rounded-full bg-terracotta text-cream hover:bg-terracotta-dark dark:bg-turmeric dark:text-night-bg dark:hover:bg-turmeric-glow font-semibold text-sm shadow-card hover:shadow-card-hover transition-all duration-200"
          >
            Proceed to Checkout <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
