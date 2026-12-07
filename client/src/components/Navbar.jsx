import { useEffect, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  ShoppingBasket,
  User,
  LogOut,
  Menu,
  X,
  ShieldCheck,
  Package,
  Check,
  ArrowRight,
} from 'lucide-react';
import leafMark from '../assets/leafMark.svg';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { formatCurrency } from '../utils/formatters';
import ThemeToggle from './ThemeToggle';

export default function Navbar() {
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const { itemCount, subtotal, lastAddedItem, dismissMiniCart } = useCart();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [bumpTick, setBumpTick] = useState(0);

  useEffect(() => {
    if (lastAddedItem?.timestamp) {
      setBumpTick(lastAddedItem.timestamp);
    }
  }, [lastAddedItem?.timestamp]);

  const handleLogout = async () => {
    await logout();
    setMobileOpen(false);
    navigate('/', { replace: true });
  };

  const navLinkClass = ({ isActive }) =>
    `text-sm font-medium transition ${
      isActive
        ? 'text-forest dark:text-night-accent font-semibold underline underline-offset-4'
        : 'text-bark/75 hover:text-forest dark:text-night-muted dark:hover:text-night-text'
    }`;

  return (
    <header className="sticky top-0 z-40 bg-cream/95 dark:bg-night-bg/95 backdrop-blur-md border-b border-bark/10 dark:border-night-border shadow-sm transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-3 group">
          <img
            src={leafMark}
            alt="GreenRoots organic harvest emblem"
            className="w-9 h-9 sm:w-10 sm:h-10 shrink-0 group-hover:scale-105 transition-transform duration-200 drop-shadow-sm"
          />
          <div className="leading-none">
            <span className="font-serif text-xl font-bold text-forest dark:text-night-text tracking-[0.02em] block">
              GreenRoots
            </span>
            <span className="hidden sm:block text-[9.5px] uppercase tracking-[0.2em] text-leaf dark:text-turmeric font-bold mt-1">
              Organic Harvest Market
            </span>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden md:flex items-center gap-7">
          <NavLink to="/" end className={navLinkClass}>
            Home
          </NavLink>
          <NavLink to="/shop" className={navLinkClass}>
            Harvest Market
          </NavLink>
          <NavLink to="/fast-food" className={navLinkClass}>
            Fast Food
          </NavLink>
          <NavLink to="/farms" className={navLinkClass}>
            Our Farms
          </NavLink>
          {isAuthenticated && (
            <NavLink to="/orders" className={navLinkClass}>
              My Orders
            </NavLink>
          )}
          {isAdmin && (
            <NavLink to="/admin" className={navLinkClass}>
              <span className="inline-flex items-center gap-1 text-harvest dark:text-amber-400 font-semibold">
                <ShieldCheck className="w-4 h-4" />
                Admin
              </span>
            </NavLink>
          )}
        </nav>

        {/* Right Actions */}
        <div className="hidden md:flex items-center gap-3">
          <ThemeToggle />

          <div className="relative">
            <Link
              to="/cart"
              onClick={dismissMiniCart}
              aria-label={`Basket (${itemCount} ${itemCount === 1 ? 'item' : 'items'})`}
              className="relative inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-linen hover:bg-sage-soft/60 text-forest dark:bg-night-elevated dark:hover:bg-night-border dark:text-night-text text-sm font-medium transition"
            >
              <span
                key={bumpTick || 'idle'}
                className={`inline-flex items-center gap-2 ${bumpTick ? 'gr-cart-bump' : ''}`}
              >
                <ShoppingBasket className="w-4 h-4" />
                <span>Basket</span>
                {itemCount > 0 && (
                  <span className="inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full bg-terracotta text-cream dark:bg-turmeric dark:text-night-bg text-xs font-bold tabular-nums">
                    {itemCount}
                  </span>
                )}
              </span>
            </Link>

            {lastAddedItem && isAuthenticated && (
              <div
                role="status"
                aria-live="polite"
                className="gr-chip-enter absolute right-0 top-full mt-2 w-80 rounded-2xl bg-white dark:bg-night-surface border border-bark/15 dark:border-night-border shadow-xl p-4 z-50"
              >
                <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-bark/10 dark:border-night-border">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-forest dark:text-sage">
                    <Check className="w-3.5 h-3.5" />
                    Added to basket
                  </span>
                  <button
                    type="button"
                    onClick={dismissMiniCart}
                    aria-label="Close mini basket preview"
                    className="p-1 rounded-full text-bark/75 hover:text-bark hover:bg-linen dark:text-night-muted dark:hover:text-night-text dark:hover:bg-night-elevated transition"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="flex items-center gap-3 py-3">
                  {lastAddedItem.imageUrl && (
                    <img
                      src={lastAddedItem.imageUrl}
                      alt={lastAddedItem.name}
                      className="w-12 h-12 rounded-xl object-cover bg-linen dark:bg-night-elevated shrink-0"
                    />
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-forest dark:text-night-text truncate">
                      {lastAddedItem.name}
                    </p>
                    <p className="text-xs text-bark/75 dark:text-night-muted">
                      {lastAddedItem.quantity} × {formatCurrency(lastAddedItem.price)} / {lastAddedItem.unit}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs pt-2 border-t border-bark/10 dark:border-night-border mb-3">
                  <span className="text-bark/75 dark:text-night-muted">
                    Basket ({itemCount} {itemCount === 1 ? 'item' : 'items'})
                  </span>
                  <span className="font-bold text-forest dark:text-night-text tabular-nums">
                    {formatCurrency(subtotal)}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <Link
                    to="/cart"
                    onClick={dismissMiniCart}
                    className="text-center py-2 px-3 rounded-xl border border-forest/25 text-forest dark:border-night-border dark:text-night-text text-xs font-semibold hover:bg-linen dark:hover:bg-night-elevated transition"
                  >
                    View Basket
                  </Link>
                  <Link
                    to="/checkout"
                    onClick={dismissMiniCart}
                    className="inline-flex items-center justify-center gap-1 py-2 px-3 rounded-xl bg-terracotta text-cream hover:bg-terracotta-dark dark:bg-turmeric dark:text-night-bg dark:hover:bg-turmeric-glow text-xs font-semibold transition"
                  >
                    Checkout <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            )}
          </div>

          {isAuthenticated ? (
            <div className="flex items-center gap-2 pl-2 border-l border-bark/10 dark:border-night-border">
              <Link
                to="/profile"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full hover:bg-linen dark:hover:bg-night-elevated text-sm font-medium text-forest dark:text-night-text transition"
              >
                <User className="w-4 h-4" />
                <span className="max-w-[110px] truncate">{user.name.split(' ')[0]}</span>
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                title="Log out"
                aria-label="Log out"
                className="p-2 rounded-full text-bark/75 hover:text-red-700 hover:bg-red-50 dark:text-night-muted dark:hover:text-red-300 dark:hover:bg-red-950/40 transition"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                to="/login"
                className="px-4 py-2 rounded-full text-sm font-medium text-forest hover:bg-linen dark:text-night-text dark:hover:bg-night-elevated transition"
              >
                Log in
              </Link>
              <Link
                to="/register"
                className="px-4 py-2 rounded-full text-sm font-semibold bg-terracotta text-cream hover:bg-terracotta-dark dark:bg-turmeric dark:text-night-bg dark:hover:bg-turmeric-glow shadow-sm transition"
              >
                Join Free
              </Link>
            </div>
          )}
        </div>

        {/* Mobile actions */}
        <div className="flex md:hidden items-center gap-2">
          <ThemeToggle />
          <Link
            to="/cart"
            onClick={dismissMiniCart}
            className="relative p-2 text-forest dark:text-night-text"
            aria-label={`Basket (${itemCount} ${itemCount === 1 ? 'item' : 'items'})`}
          >
            <span
              key={bumpTick || 'idle'}
              className={`relative inline-flex ${bumpTick ? 'gr-cart-bump' : ''}`}
            >
              <ShoppingBasket className="w-5 h-5" />
              {itemCount > 0 && (
                <span className="absolute -top-1.5 -right-2 w-5 h-5 rounded-full bg-terracotta text-cream dark:bg-turmeric dark:text-night-bg text-[11px] flex items-center justify-center font-bold tabular-nums">
                  {itemCount}
                </span>
              )}
            </span>
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen((o) => !o)}
            className="p-2 rounded-lg text-forest hover:bg-linen dark:text-night-text dark:hover:bg-night-elevated"
            aria-label="Toggle navigation"
          >
            {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="md:hidden border-t border-bark/10 dark:border-night-border bg-cream dark:bg-night-surface px-4 py-4 space-y-3">
          <Link to="/" onClick={() => setMobileOpen(false)} className="block py-1.5 text-sm font-medium text-forest dark:text-night-text">
            Home
          </Link>
          <Link to="/shop" onClick={() => setMobileOpen(false)} className="block py-1.5 text-sm font-medium text-forest dark:text-night-text">
            Harvest Market
          </Link>
          <Link to="/fast-food" onClick={() => setMobileOpen(false)} className="block py-1.5 text-sm font-medium text-forest dark:text-night-text">
            Fast Food
          </Link>
          <Link to="/farms" onClick={() => setMobileOpen(false)} className="block py-1.5 text-sm font-medium text-forest dark:text-night-text">
            Our Farms
          </Link>
          {isAuthenticated && (
            <>
              <Link to="/orders" onClick={() => setMobileOpen(false)} className="flex items-center gap-2 py-1.5 text-sm font-medium text-forest dark:text-night-text">
                <Package className="w-4 h-4" /> My Orders
              </Link>
              <Link to="/profile" onClick={() => setMobileOpen(false)} className="flex items-center gap-2 py-1.5 text-sm font-medium text-forest dark:text-night-text">
                <User className="w-4 h-4" /> Profile
              </Link>
            </>
          )}
          {isAdmin && (
            <Link to="/admin" onClick={() => setMobileOpen(false)} className="flex items-center gap-2 py-1.5 text-sm font-semibold text-harvest dark:text-amber-400">
              <ShieldCheck className="w-4 h-4" /> Admin Dashboard
            </Link>
          )}
          <div className="flex items-center justify-between pt-2 border-t border-bark/10 dark:border-night-border">
            <span className="text-xs font-medium text-bark/70 dark:text-night-muted">Appearance</span>
            <ThemeToggle />
          </div>
          <div className="pt-2 border-t border-bark/10 dark:border-night-border flex gap-2">
            {isAuthenticated ? (
              <button
                type="button"
                onClick={handleLogout}
                className="w-full py-2 rounded-full border border-red-200 text-red-700 dark:border-red-800/60 dark:text-red-300 text-sm font-medium"
              >
                Log out
              </button>
            ) : (
              <>
                <Link to="/login" onClick={() => setMobileOpen(false)} className="flex-1 text-center py-2 rounded-full border border-forest/20 text-forest dark:border-night-border dark:text-night-text text-sm font-medium">
                  Log in
                </Link>
                <Link to="/register" onClick={() => setMobileOpen(false)} className="flex-1 text-center py-2 rounded-full bg-terracotta text-cream dark:bg-turmeric dark:text-night-bg text-sm font-semibold">
                  Join Free
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
