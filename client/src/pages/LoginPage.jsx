import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { GoogleLogin } from '@react-oauth/google';
import { ArrowLeft, Eye, EyeOff, KeyRound, ShieldCheck, Sprout, UserCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { getApiErrorMessage, requestPasswordReset } from '../services/api';
import Button from '../components/Button';

const INPUT_CLASS =
  'w-full px-3.5 py-2.5 rounded-xl border border-bark/15 bg-cream/50 text-bark placeholder:text-bark/60 text-sm focus:outline-none focus:ring-2 focus:ring-forest/30 dark:border-night-border dark:bg-night-elevated dark:text-night-text dark:placeholder:text-night-muted/70 dark:focus:ring-night-accent/40';

const HAS_GOOGLE_CLIENT = Boolean((import.meta.env.VITE_GOOGLE_CLIENT_ID || '').trim());

const DEMO_CUSTOMER_CREDS = {
  email: import.meta.env.VITE_DEMO_CUSTOMER_EMAIL || 'clara@example.com',
  password: import.meta.env.VITE_DEMO_CUSTOMER_PASSWORD || 'FreshHarvest!2026',
};

const DEMO_ADMIN_CREDS = {
  email: import.meta.env.VITE_DEMO_ADMIN_EMAIL || 'admin@greenroots.farm',
  password: import.meta.env.VITE_DEMO_ADMIN_PASSWORD || 'GreenRootsAdmin!2026',
};

/**
 * Shared Google Sign-In divider & official button rendered when VITE_GOOGLE_CLIENT_ID is set.
 */
export function GoogleAuthSection({
  onCredential,
  onError,
  text = 'continue_with',
  disabled = false,
}) {
  if (!HAS_GOOGLE_CLIENT) return null;

  return (
    <div className="space-y-4">
      <div className="flex justify-center">
        <div className={disabled ? 'pointer-events-none opacity-60' : ''}>
          <GoogleLogin
            onSuccess={(res) => {
              if (res?.credential) {
                onCredential?.(res.credential);
              } else {
                onError?.();
              }
            }}
            onError={onError}
            text={text}
            shape="pill"
            theme="outline"
            size="large"
            width="320"
          />
        </div>
      </div>

      <div className="flex items-center gap-3 text-xs text-bark/65 dark:text-night-muted">
        <span className="h-px flex-1 bg-bark/15 dark:bg-night-border" />
        <span className="uppercase tracking-wider font-semibold">or with email</span>
        <span className="h-px flex-1 bg-bark/15 dark:bg-night-border" />
      </div>
    </div>
  );
}

export default function LoginPage() {
  const { login, loginWithGoogle, completePasswordReset } = useAuth();
  const { addToCart } = useCart();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const fromState = location.state?.from;
  const searchParams = new URLSearchParams(location.search);
  const urlMode = searchParams.get('mode');
  const urlToken = searchParams.get('token') || '';
  const redirectTo =
    (fromState ? `${fromState.pathname}${fromState.search || ''}${fromState.hash || ''}` : null) ||
    searchParams.get('redirectTo') ||
    '/';
  const pendingCartItem = location.state?.pendingCartItem;

  const [view, setView] = useState(urlMode === 'reset' ? 'reset' : urlMode === 'forgot' ? 'forgot' : 'login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [forgotEmail, setForgotEmail] = useState('');
  const [resetPreview, setResetPreview] = useState(null);
  const [resetToken, setResetToken] = useState(urlToken);
  const [newPassword, setNewPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);

  useEffect(() => {
    if (urlMode === 'reset') {
      setView('reset');
      if (urlToken) setResetToken(urlToken);
    } else if (urlMode === 'forgot') {
      setView('forgot');
    }
  }, [urlMode, urlToken]);

  const finishAuthSuccess = (user, greetingPrefix = 'Welcome back') => {
    const firstName = (user?.name || 'Friend').split(' ')[0];
    if (pendingCartItem?.product) {
      const qty = pendingCartItem.quantity || 1;
      addToCart(pendingCartItem.product, qty, user.id || user._id);
      showToast(
        `${greetingPrefix}, ${firstName}! Added ${pendingCartItem.product.name} to your basket.`
      );
    } else {
      showToast(`${greetingPrefix}, ${firstName}!`);
    }
    navigate(redirectTo, { replace: true });
  };

  const performLogin = async (creds) => {
    setSubmitting(true);
    try {
      const user = await login(creds);
      finishAuthSuccess(user);
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleSuccess = async (credential) => {
    setSubmitting(true);
    try {
      const user = await loginWithGoogle(credential);
      finishAuthSuccess(user, 'Welcome');
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Google Sign-In failed. Please try again.'), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    await performLogin({ email, password, rememberMe });
  };

  const handleForgotSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setResetPreview(null);
    try {
      const res = await requestPasswordReset(forgotEmail);
      showToast(res.message || 'Password reset instructions ready.');
      if (res?.data?.resetToken) {
        setResetPreview(res.data);
        setResetToken(res.data.resetToken);
      }
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const user = await completePasswordReset({ token: resetToken, password: newPassword });
      finishAuthSuccess(user, 'Password updated — welcome');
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
            {view === 'login' ? (
              <Sprout className="w-6 h-6 text-sage dark:text-night-accent" />
            ) : (
              <KeyRound className="w-6 h-6 text-sage dark:text-night-accent" />
            )}
          </div>
          <h1 className="font-serif text-2xl font-bold text-forest dark:text-night-text">
            {view === 'login'
              ? 'Welcome Back'
              : view === 'forgot'
                ? 'Reset Your Password'
                : 'Choose a New Password'}
          </h1>
          <p className="text-sm text-bark/75 dark:text-night-muted mt-1">
            {view === 'login'
              ? 'Log in to order fresh farm produce'
              : view === 'forgot'
                ? 'Enter your account email to generate a 15-minute reset link'
                : 'Enter your reset token and a new password'}
          </p>
        </div>

        {view === 'login' && (
          <>
            <GoogleAuthSection
              disabled={submitting}
              text="continue_with"
              onCredential={handleGoogleSuccess}
              onError={() => showToast('Google Sign-In was cancelled or failed.', 'error')}
            />

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-bark/80 dark:text-night-muted mb-1">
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
                <label className="block text-xs font-semibold text-bark/80 dark:text-night-muted mb-1">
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
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-bark/70 hover:text-forest hover:bg-linen dark:text-night-muted dark:hover:text-night-text dark:hover:bg-night-border transition"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 text-xs">
                <label className="inline-flex items-center gap-2 text-bark/80 dark:text-night-muted cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="rounded border-bark/25 text-terracotta focus:ring-forest/30 dark:bg-night-elevated dark:border-night-border"
                  />
                  <span>Remember me</span>
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setForgotEmail(email);
                    setResetPreview(null);
                    setView('forgot');
                  }}
                  className="font-semibold text-forest hover:text-terracotta dark:text-night-accent dark:hover:text-turmeric transition"
                >
                  Forgot password?
                </button>
              </div>

              <Button type="submit" disabled={submitting} className="w-full py-3">
                {submitting ? 'Signing in...' : 'Log In'}
              </Button>
            </form>

            {/* Quick Demo Login for portfolio reviewers */}
            <div className="rounded-2xl bg-linen/80 dark:bg-night-elevated/80 border border-bark/10 dark:border-night-border p-3.5 space-y-2.5">
              <p className="text-[11px] font-bold uppercase tracking-wider text-bark/75 dark:text-night-muted text-center">
                Quick Demo Login
              </p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => performLogin({ ...DEMO_CUSTOMER_CREDS, rememberMe })}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-full bg-white dark:bg-night-surface border border-bark/15 dark:border-night-border text-xs font-semibold text-forest dark:text-night-text hover:bg-cream dark:hover:bg-night-border disabled:opacity-50 transition"
                >
                  <UserCheck className="w-3.5 h-3.5 text-leaf dark:text-night-accent" aria-hidden="true" />
                  Demo Customer
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => performLogin({ ...DEMO_ADMIN_CREDS, rememberMe })}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-full bg-white dark:bg-night-surface border border-bark/15 dark:border-night-border text-xs font-semibold text-forest dark:text-night-text hover:bg-cream dark:hover:bg-night-border disabled:opacity-50 transition"
                >
                  <ShieldCheck className="w-3.5 h-3.5 text-turmeric" aria-hidden="true" />
                  Demo Admin
                </button>
              </div>
            </div>

            <p className="text-center text-sm text-bark/75 dark:text-night-muted">
              New to GreenRoots?{' '}
              <Link
                to="/register"
                state={location.state}
                className="font-semibold text-forest dark:text-night-accent hover:underline"
              >
                Create an account
              </Link>
            </p>
          </>
        )}

        {view === 'forgot' && (
          <div className="space-y-4">
            <form onSubmit={handleForgotSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-bark/80 dark:text-night-muted mb-1">
                  Account Email Address
                </label>
                <input
                  type="email"
                  required
                  value={forgotEmail}
                  onChange={(e) => setForgotEmail(e.target.value)}
                  placeholder="you@example.com"
                  className={INPUT_CLASS}
                />
              </div>

              <Button type="submit" disabled={submitting} className="w-full py-3">
                {submitting ? 'Generating Link...' : 'Send Reset Link'}
              </Button>
            </form>

            {resetPreview?.resetToken && (
              <div className="rounded-2xl bg-sage-soft/50 dark:bg-emerald-950/60 border border-leaf/30 dark:border-emerald-800 p-4 space-y-2.5 text-xs">
                <p className="font-semibold text-forest dark:text-night-accent">
                  Dev / Demo Reset Token Ready (valid {resetPreview.expiresInMinutes} min)
                </p>
                <p className="font-mono break-all text-[11px] bg-white/80 dark:bg-night-bg px-2.5 py-1.5 rounded-lg text-bark dark:text-night-text">
                  {resetPreview.resetToken}
                </p>
                <button
                  type="button"
                  onClick={() => setView('reset')}
                  className="w-full py-2 rounded-full bg-forest text-cream hover:bg-forest-light dark:bg-turmeric dark:text-night-bg font-semibold transition"
                >
                  Continue to Set New Password
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={() => setView('login')}
              className="inline-flex items-center justify-center gap-1.5 w-full text-xs font-semibold text-forest dark:text-night-accent hover:underline"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Back to Log In
            </button>
          </div>
        )}

        {view === 'reset' && (
          <div className="space-y-4">
            <form onSubmit={handleResetSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-bark/80 dark:text-night-muted mb-1">
                  Reset Token
                </label>
                <input
                  type="text"
                  required
                  value={resetToken}
                  onChange={(e) => setResetToken(e.target.value)}
                  placeholder="Paste reset token"
                  className={`${INPUT_CLASS} font-mono text-xs`}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-bark/80 dark:text-night-muted mb-1">
                  New Password (minimum 8 characters)
                </label>
                <div className="relative">
                  <input
                    type={showNewPassword ? 'text' : 'password'}
                    required
                    minLength={8}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Choose a strong password"
                    className={`${INPUT_CLASS} pr-11`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPassword((prev) => !prev)}
                    aria-label={showNewPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-bark/70 hover:text-forest hover:bg-linen dark:text-night-muted dark:hover:text-night-text dark:hover:bg-night-border transition"
                  >
                    {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <Button type="submit" disabled={submitting} className="w-full py-3">
                {submitting ? 'Updating Password...' : 'Update Password & Sign In'}
              </Button>
            </form>

            <button
              type="button"
              onClick={() => setView('login')}
              className="inline-flex items-center justify-center gap-1.5 w-full text-xs font-semibold text-forest dark:text-night-accent hover:underline"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Back to Log In
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
