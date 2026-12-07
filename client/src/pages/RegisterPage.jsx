import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Sprout } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { getApiErrorMessage } from '../services/api';
import Button from '../components/Button';
import { GoogleAuthSection } from './LoginPage';

const INPUT_CLASS =
  'w-full px-3.5 py-2.5 rounded-xl border border-bark/15 bg-cream/50 text-bark placeholder:text-bark/60 text-sm focus:outline-none focus:ring-2 focus:ring-forest/30 dark:border-night-border dark:bg-night-elevated dark:text-night-text dark:placeholder:text-night-muted/70 dark:focus:ring-night-accent/40';

export default function RegisterPage() {
  const { register, loginWithGoogle } = useAuth();
  const { addToCart } = useCart();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const fromState = location.state?.from;
  const searchParams = new URLSearchParams(location.search);
  const redirectTo =
    (fromState ? `${fromState.pathname}${fromState.search || ''}${fromState.hash || ''}` : null) ||
    searchParams.get('redirectTo') ||
    '/shop';
  const pendingCartItem = location.state?.pendingCartItem;

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    phone: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const finishRegisterSuccess = (user) => {
    const firstName = (user?.name || 'Friend').split(' ')[0];
    if (pendingCartItem?.product) {
      const qty = pendingCartItem.quantity || 1;
      addToCart(pendingCartItem.product, qty, user.id || user._id);
      showToast(
        `Welcome to GreenRoots, ${firstName}! Added ${pendingCartItem.product.name} to your basket.`
      );
    } else {
      showToast(`Welcome to GreenRoots, ${firstName}!`);
    }
    navigate(redirectTo, { replace: true });
  };

  const handleGoogleRegister = async (credential) => {
    setSubmitting(true);
    try {
      const user = await loginWithGoogle(credential);
      finishRegisterSuccess(user);
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Google Sign-In failed. Please try again.'), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const user = await register(form);
      finishRegisterSuccess(user);
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-14">
      <div className="rounded-3xl bg-white dark:bg-night-surface border border-bark/10 dark:border-night-border p-8 shadow-sm space-y-6">
        <div className="text-center">
          <div className="w-12 h-12 rounded-full bg-forest text-cream dark:bg-night-elevated dark:border dark:border-night-border flex items-center justify-center mx-auto mb-3">
            <Sprout className="w-6 h-6 text-sage dark:text-night-accent" />
          </div>
          <h1 className="font-serif text-2xl font-bold text-forest dark:text-night-text">
            Join GreenRoots
          </h1>
          <p className="text-sm text-bark/75 dark:text-night-muted mt-1">
            Fresh organic harvests straight from local farms
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-bark/75 dark:text-night-muted mb-1">
              Full Name
            </label>
            <input
              required
              minLength={2}
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              placeholder="Clara Bennett"
              className={INPUT_CLASS}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-bark/75 dark:text-night-muted mb-1">
              Email Address
            </label>
            <input
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
              placeholder="clara@example.com"
              className={INPUT_CLASS}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-bark/75 dark:text-night-muted mb-1">
              Phone (optional)
            </label>
            <input
              value={form.phone}
              onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
              placeholder="555-0199"
              className={INPUT_CLASS}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-bark/75 dark:text-night-muted mb-1">
              Password (minimum 8 characters)
            </label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                required
                minLength={8}
                value={form.password}
                onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
                placeholder="Create a strong password"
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
            {submitting ? 'Creating Account...' : 'Create Account'}
          </Button>
        </form>

        <GoogleAuthSection
          disabled={submitting}
          text="signup_with"
          onCredential={handleGoogleRegister}
          onError={() => showToast('Google Sign-Up was cancelled or failed.', 'error')}
        />

        <p className="text-center text-sm text-bark/70 dark:text-night-muted mt-6">
          Already have an account?{' '}
          <Link
            to="/login"
            state={location.state}
            className="font-semibold text-forest dark:text-night-accent hover:underline"
          >
            Log in
          </Link>
        </p>
      </div>
    </div>
  );
}
