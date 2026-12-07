import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Sprout } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { getApiErrorMessage } from '../services/api';
import Button from '../components/Button';

const DEMO_ADMIN =
  import.meta.env.DEV &&
  import.meta.env.VITE_DEMO_ADMIN_EMAIL &&
  import.meta.env.VITE_DEMO_ADMIN_PASSWORD
    ? {
        email: import.meta.env.VITE_DEMO_ADMIN_EMAIL,
        password: import.meta.env.VITE_DEMO_ADMIN_PASSWORD,
      }
    : null;

const DEMO_CUSTOMER =
  import.meta.env.DEV &&
  import.meta.env.VITE_DEMO_CUSTOMER_EMAIL &&
  import.meta.env.VITE_DEMO_CUSTOMER_PASSWORD
    ? {
        email: import.meta.env.VITE_DEMO_CUSTOMER_EMAIL,
        password: import.meta.env.VITE_DEMO_CUSTOMER_PASSWORD,
      }
    : null;

const INPUT_CLASS =
  'w-full px-3.5 py-2.5 rounded-xl border border-bark/15 bg-cream/50 text-bark placeholder:text-bark/45 text-sm focus:outline-none focus:ring-2 focus:ring-forest/30 dark:border-night-border dark:bg-night-elevated dark:text-night-text dark:placeholder:text-night-muted/60 dark:focus:ring-night-accent/40';

export default function LoginPage() {
  const { login } = useAuth();
  const { addToCart } = useCart();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const fromState = location.state?.from;
  const searchParams = new URLSearchParams(location.search);
  const redirectTo =
    (fromState ? `${fromState.pathname}${fromState.search || ''}${fromState.hash || ''}` : null) ||
    searchParams.get('redirectTo') ||
    '/';
  const pendingCartItem = location.state?.pendingCartItem;

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const performLogin = async (creds) => {
    setSubmitting(true);
    try {
      const user = await login(creds);
      const firstName = user.name.split(' ')[0];
      if (pendingCartItem?.product) {
        const qty = pendingCartItem.quantity || 1;
        addToCart(pendingCartItem.product, qty, user.id || user._id);
        showToast(
          `Welcome back, ${firstName}! Added ${pendingCartItem.product.name} to your basket.`
        );
      } else {
        showToast(`Welcome back, ${firstName}!`);
      }
      navigate(redirectTo, { replace: true });
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    await performLogin({ email, password });
  };

  const handleDemoLogin = async (account) => {
    if (!account) return;
    setEmail(account.email);
    setPassword(account.password);
    await performLogin(account);
  };

  return (
    <div className="max-w-md mx-auto px-4 py-14">
      <div className="rounded-3xl bg-white dark:bg-night-surface border border-bark/10 dark:border-night-border p-8 shadow-sm">
        <div className="text-center mb-6">
          <div className="w-12 h-12 rounded-full bg-forest text-cream dark:bg-night-elevated dark:border dark:border-night-border flex items-center justify-center mx-auto mb-3">
            <Sprout className="w-6 h-6 text-sage dark:text-night-accent" />
          </div>
          <h1 className="font-serif text-2xl font-bold text-forest dark:text-night-text">
            Welcome Back
          </h1>
          <p className="text-sm text-bark/65 dark:text-night-muted mt-1">
            Log in to order fresh farm produce
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-bark/75 dark:text-night-muted mb-1">
              Email Address
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className={INPUT_CLASS}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-bark/75 dark:text-night-muted mb-1">
              Password
            </label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className={`${INPUT_CLASS} pr-11`}
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-bark/60 hover:text-forest hover:bg-linen dark:text-night-muted dark:hover:text-night-text dark:hover:bg-night-border transition"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <Button type="submit" disabled={submitting} className="w-full py-3">
            {submitting ? 'Signing in...' : 'Log In'}
          </Button>
        </form>

        {import.meta.env.DEV && (DEMO_ADMIN || DEMO_CUSTOMER) && (
          <div className="mt-6 pt-5 border-t border-bark/10 dark:border-night-border space-y-2.5">
            <p className="text-[11px] uppercase tracking-wider font-semibold text-bark/55 dark:text-night-muted text-center">
              Development Demo Login
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {DEMO_CUSTOMER && (
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={submitting}
                  onClick={() => handleDemoLogin(DEMO_CUSTOMER)}
                >
                  Demo Customer
                </Button>
              )}
              {DEMO_ADMIN && (
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={submitting}
                  onClick={() => handleDemoLogin(DEMO_ADMIN)}
                >
                  Demo Admin
                </Button>
              )}
            </div>
          </div>
        )}

        <p className="text-center text-sm text-bark/70 dark:text-night-muted mt-6">
          New to GreenRoots?{' '}
          <Link
            to="/register"
            state={location.state}
            className="font-semibold text-forest dark:text-night-accent hover:underline"
          >
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}
