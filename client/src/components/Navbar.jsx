import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  ShoppingBasket,
  User,
  LogOut,
  Menu,
  X,
  ShieldCheck,
  Package,
} from 'lucide-react';
import leafMark from '../assets/leafMark.svg';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import ThemeToggle from './ThemeToggle';

export default function Navbar() {
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const { itemCount } = useCart();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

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
    <header className="sticky top-0 z-40 bg-cream/90 dark:bg-night-bg/90 backdrop-blur-md border-b border-bark/10 dark:border-night-border transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2.5 group">
          <img
            src={leafMark}
            alt="GreenRoots logo"
            className="w-9 h-9 rounded-full group-hover:scale-105 transition-transform"
          />
          <div className="leading-tight">
            <span className="font-serif text-xl font-bold text-forest dark:text-night-text tracking-tight">
              GreenRoots
            </span>
            <span className="hidden sm:block text-[10px] uppercase tracking-widest text-forest-light dark:text-night-accent font-semibold">
              Farm-to-Table Organics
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

          <Link
            to="/cart"
            className="relative inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-linen hover:bg-sage-soft/60 text-forest dark:bg-night-elevated dark:hover:bg-night-border dark:text-night-text text-sm font-medium transition"
          >
            <ShoppingBasket className="w-4 h-4" />
            <span>Basket</span>
            {itemCount > 0 && (
              <span className="inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full bg-forest text-cream dark:bg-sage dark:text-forest-dark text-xs font-bold">
                {itemCount}
              </span>
            )}
          </Link>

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
                className="p-2 rounded-full text-bark/60 hover:text-red-700 hover:bg-red-50 dark:text-night-muted dark:hover:text-red-300 dark:hover:bg-red-950/40 transition"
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
                className="px-4 py-2 rounded-full text-sm font-semibold bg-forest text-cream hover:bg-forest-light dark:bg-sage dark:text-forest-dark dark:hover:bg-sage-soft transition"
              >
                Join Free
              </Link>
            </div>
          )}
        </div>

        {/* Mobile actions */}
        <div className="flex md:hidden items-center gap-2">
          <ThemeToggle />
          <Link to="/cart" className="relative p-2 text-forest dark:text-night-text" aria-label="Basket">
            <ShoppingBasket className="w-5 h-5" />
            {itemCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 w-5 h-5 rounded-full bg-forest text-cream dark:bg-sage dark:text-forest-dark text-[11px] flex items-center justify-center font-bold">
                {itemCount}
              </span>
            )}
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
                <Link to="/register" onClick={() => setMobileOpen(false)} className="flex-1 text-center py-2 rounded-full bg-forest text-cream dark:bg-sage dark:text-forest-dark text-sm font-semibold">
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
