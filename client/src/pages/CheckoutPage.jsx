import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  Briefcase,
  Check,
  CreditCard,
  Home,
  MapPin,
  Plus,
  Tag,
  Truck,
  CheckCircle2,
  X,
} from 'lucide-react';
import api, {
  createRazorpayPaymentOrder,
  getApiErrorMessage,
  getAvailableCoupons,
  getPaymentConfig,
  validateCouponCode,
  verifyRazorpayPayment,
} from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { formatCurrency } from '../utils/formatters';
import {
  ADDRESS_TYPES,
  INDIA_PHONE_REGEX,
  INDIA_PINCODE_REGEX,
  INDIAN_STATES_AND_UTS,
  MAJOR_CITIES_BY_STATE,
  lookupIndianPincode,
  sanitizeIndianPhoneInput,
} from '../utils/indiaData';
import EmptyState from '../components/EmptyState';
import { AnimatedCurrency, CheckoutStepper } from '../components/Badge';
import AddressAutocomplete, { composeVerifiedStreet } from '../components/AddressAutocomplete';

const INPUT_CLASS =
  'w-full px-3.5 py-2.5 rounded-xl border border-bark/15 bg-cream/50 text-bark placeholder:text-bark/45 text-sm focus:outline-none focus:ring-2 focus:ring-forest/30 dark:border-night-border dark:bg-night-elevated dark:text-night-text dark:placeholder:text-night-muted/60 dark:focus:ring-night-accent/40';

const RAZORPAY_SCRIPT_SRC = 'https://checkout.razorpay.com/v1/checkout.js';

let razorpayScriptPromise = null;

function loadRazorpayScript() {
  if (typeof window !== 'undefined' && window.Razorpay) {
    return Promise.resolve(true);
  }
  if (razorpayScriptPromise) {
    return razorpayScriptPromise;
  }

  razorpayScriptPromise = new Promise((resolve) => {
    const script = document.createElement('script');
    script.src = RAZORPAY_SCRIPT_SRC;
    script.async = true;
    script.onload = () => resolve(Boolean(window.Razorpay));
    script.onerror = () => {
      razorpayScriptPromise = null;
      resolve(false);
    };
    document.body.appendChild(script);
  });
  return razorpayScriptPromise;
}

function buildAddressForm(source, user) {
  if (source) {
    return {
      fullName: source.fullName || user?.name || '',
      phone: sanitizeIndianPhoneInput(source.phone || user?.phone || ''),
      street: source.street || '',
      landmark: source.landmark || '',
      locality: source.locality || '',
      pincode: String(source.pincode || source.postalCode || '').replace(/\D/g, '').slice(0, 6),
      city: source.city || '',
      state: source.state || '',
      country: 'India',
      addressType: source.addressType || 'Home',
      coordinates: source.coordinates || undefined,
    };
  }
  return {
    fullName: user?.name || '',
    phone: sanitizeIndianPhoneInput(user?.phone || ''),
    street: '',
    landmark: '',
    locality: '',
    pincode: '',
    city: '',
    state: '',
    country: 'India',
    addressType: 'Home',
    coordinates: undefined,
  };
}

export default function CheckoutPage() {
  const { user, addAddress } = useAuth();
  const {
    items,
    validating,
    subtotal,
    shippingEstimate,
    taxEstimate,
    totalEstimate,
    clearCart,
    validateCart,
  } = useCart();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const savedAddresses = user?.addresses || [];
  const defaultSaved =
    savedAddresses.find((a) => a.isDefault) || savedAddresses[0] || null;

  const [selectedAddressId, setSelectedAddressId] = useState(
    () => defaultSaved?._id || 'new'
  );
  const [shippingAddress, setShippingAddress] = useState(() =>
    buildAddressForm(defaultSaved, user)
  );
  const [flatNo, setFlatNo] = useState('');
  const [streetArea, setStreetArea] = useState(() => defaultSaved?.street || '');
  const [isAddressVerified, setIsAddressVerified] = useState(() =>
    Boolean(defaultSaved?.street && defaultSaved.street.trim().length >= 8)
  );
  const [showAddressVerifyError, setShowAddressVerifyError] = useState(false);
  const [saveNewAddress, setSaveNewAddress] = useState(false);
  const [pincodeInfo, setPincodeInfo] = useState(null);
  const [pincodeLoading, setPincodeLoading] = useState(false);
  const [pincodeError, setPincodeError] = useState('');

  const [paymentMethod, setPaymentMethod] = useState('COD');
  const [onlinePaymentEnabled, setOnlinePaymentEnabled] = useState(false);
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [checkoutError, setCheckoutError] = useState(null);

  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [couponFeedback, setCouponFeedback] = useState(null);
  const [applyingCoupon, setApplyingCoupon] = useState(false);
  const [availableCoupons, setAvailableCoupons] = useState([]);

  useEffect(() => {
    validateCart({ showNotification: true });
    // Validate cart once whenever the checkout page opens
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    let active = true;
    getAvailableCoupons()
      .then((list) => {
        if (active) setAvailableCoupons(list);
      })
      .catch(() => {
        if (active) setAvailableCoupons([]);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    getPaymentConfig()
      .then((cfg) => {
        if (!active) return;
        const enabled = Boolean(cfg?.onlinePaymentEnabled);
        setOnlinePaymentEnabled(enabled);
        if (enabled) {
          setPaymentMethod('ONLINE');
        }
      })
      .catch(() => {
        if (active) setOnlinePaymentEnabled(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const applyCoupon = useCallback(
    async (rawCode, currentTotal = totalEstimate) => {
      const code = String(rawCode || '').trim().toUpperCase();
      if (!code) {
        setCouponFeedback({ type: 'error', message: 'Please enter a coupon code.' });
        return;
      }

      setApplyingCoupon(true);
      setCouponFeedback(null);
      try {
        const result = await validateCouponCode(code, currentTotal, {
          subtotal,
          items: items.map((i) => ({ productId: i.productId, quantity: i.quantity })),
        });
        const resolvedCode = result.code || result.coupon?.code || code;
        const resolvedDiscount = Number(result.discount ?? result.discountAmount ?? 0);
        setCouponInput(resolvedCode);
        setAppliedCoupon({
          ...(result.coupon || { code: resolvedCode }),
          code: resolvedCode,
          discountAmount: resolvedDiscount,
          finalTotal: result.finalTotal,
        });
        setCouponFeedback({
          type: 'success',
          message: `Coupon "${resolvedCode}" applied — you save ${formatCurrency(
            resolvedDiscount
          )}!`,
        });
      } catch (err) {
        const message = getApiErrorMessage(err, 'Invalid coupon code.');
        setAppliedCoupon(null);
        setCouponFeedback({ type: 'error', message });
      } finally {
        setApplyingCoupon(false);
      }
    },
    [subtotal, totalEstimate, items]
  );

  const handleRemoveCoupon = useCallback(() => {
    setAppliedCoupon(null);
    setCouponInput('');
    setCouponFeedback(null);
  }, []);

  // Re-evaluate an applied coupon automatically if cart subtotal or total changes
  useEffect(() => {
    if (!appliedCoupon?.code) return;
    if (subtotal <= 0) {
      setAppliedCoupon(null);
      setCouponFeedback(null);
      return;
    }

    let active = true;
    validateCouponCode(appliedCoupon.code, totalEstimate, {
      subtotal,
      items: items.map((i) => ({ productId: i.productId, quantity: i.quantity })),
    })
      .then((result) => {
        if (!active) return;
        const resolvedCode = result.code || result.coupon?.code || appliedCoupon.code;
        const resolvedDiscount = Number(result.discount ?? result.discountAmount ?? 0);
        setAppliedCoupon({
          ...(result.coupon || { code: resolvedCode }),
          code: resolvedCode,
          discountAmount: resolvedDiscount,
          finalTotal: result.finalTotal,
        });
      })
      .catch((err) => {
        if (!active) return;
        setAppliedCoupon(null);
        setCouponFeedback({
          type: 'error',
          message: getApiErrorMessage(err, 'Applied coupon is no longer valid for this cart.'),
        });
      });

    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [subtotal, totalEstimate]);

  // India Post pincode lookup whenever a 6-digit pincode is entered or selected
  useEffect(() => {
    const pin = String(shippingAddress.pincode || '').trim();
    if (!pin || pin.length < 6) {
      setPincodeInfo(null);
      setPincodeError('');
      return;
    }
    if (!INDIA_PINCODE_REGEX.test(pin)) {
      setPincodeInfo(null);
      setPincodeError('Enter a valid Indian pincode');
      return;
    }

    const controller = new AbortController();
    setPincodeLoading(true);
    setPincodeError('');

    lookupIndianPincode(pin, { signal: controller.signal }).then((res) => {
      if (res.aborted) return;
      setPincodeLoading(false);
      if (!res.ok) {
        setPincodeInfo(null);
        setPincodeError(res.error || 'Enter a valid Indian pincode');
        return;
      }

      setPincodeInfo(res);
      setPincodeError('');
      setShippingAddress((prev) => ({
        ...prev,
        state: res.state,
        city: res.city || prev.city,
        locality:
          prev.locality && res.postOffices.includes(prev.locality)
            ? prev.locality
            : res.defaultLocality,
      }));
    });

    return () => controller.abort();
  }, [shippingAddress.pincode]);

  const citySuggestions = useMemo(() => {
    const merged = [
      ...(pincodeInfo?.districts || []),
      ...(MAJOR_CITIES_BY_STATE[shippingAddress.state] || []),
      ...(shippingAddress.city ? [shippingAddress.city] : []),
    ].filter(Boolean);
    return Array.from(new Set(merged));
  }, [pincodeInfo, shippingAddress.state, shippingAddress.city]);

  const stateMismatch =
    Boolean(pincodeInfo?.state) &&
    Boolean(shippingAddress.state) &&
    shippingAddress.state !== pincodeInfo.state;

  const handleSelectSavedAddress = (addr) => {
    setSelectedAddressId(addr._id);
    setFlatNo('');
    setStreetArea(addr.street || '');
    setIsAddressVerified(Boolean(addr.street && addr.street.trim().length >= 8));
    setShowAddressVerifyError(false);
    setShippingAddress(buildAddressForm(addr, user));
    setCheckoutError(null);
  };

  const handleChooseNewAddress = () => {
    setSelectedAddressId('new');
    setFlatNo('');
    setStreetArea('');
    setIsAddressVerified(false);
    setShowAddressVerifyError(false);
    setShippingAddress(buildAddressForm(null, user));
    setPincodeInfo(null);
    setPincodeError('');
    setCheckoutError(null);
  };

  const discountAmount = appliedCoupon?.discountAmount || 0;
  const finalTotal =
    Math.round((Math.max(0, totalEstimate - discountAmount) + Number.EPSILON) * 100) / 100;

  if (items.length === 0) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-14">
        <EmptyState
          illustration="cart"
          title="No items to check out"
          description="Add fresh organic produce to your basket before checking out."
          actionLabel="Shop Harvest Market"
          actionTo="/shop"
        />
      </div>
    );
  }

  const handleField = (field, value) => {
    setShippingAddress((prev) => ({ ...prev, [field]: value }));
  };

  const handlePlaceOrder = async (e) => {
    e.preventDefault();
    setCheckoutError(null);

    if (!isAddressVerified) {
      const msg = 'Please select a verified area/street from the dropdown';
      setShowAddressVerifyError(true);
      setCheckoutError({ message: msg, items: [] });
      showToast(msg, 'error');
      return;
    }

    const finalStreet = composeVerifiedStreet(flatNo, streetArea).trim();
    if (finalStreet.length < 8) {
      const msg = 'Street / delivery address must be at least 8 characters. Include your Flat / House No. or full street name.';
      setCheckoutError({ message: msg, items: [] });
      showToast(msg, 'error');
      return;
    }

    if (!INDIA_PHONE_REGEX.test(shippingAddress.phone)) {
      const msg = 'Enter a valid 10-digit Indian mobile number starting with 6-9.';
      setCheckoutError({ message: msg, items: [] });
      showToast(msg, 'error');
      return;
    }

    if (!INDIA_PINCODE_REGEX.test(shippingAddress.pincode) || pincodeError || !pincodeInfo?.ok) {
      const msg = 'Enter a valid Indian pincode';
      setPincodeError(msg);
      setCheckoutError({ message: msg, items: [] });
      showToast(msg, 'error');
      return;
    }

    if (stateMismatch) {
      const msg = `Selected state (${shippingAddress.state}) does not match pincode ${shippingAddress.pincode} (${pincodeInfo.state}).`;
      setCheckoutError({ message: msg, items: [] });
      showToast(msg, 'error');
      return;
    }

    if (shippingAddress.country !== 'India') {
      const msg = 'Delivery is only available within India.';
      setCheckoutError({ message: msg, items: [] });
      showToast(msg, 'error');
      return;
    }

    setSubmitting(true);
    let keepSubmittingForModal = false;
    try {
      const syncResult = await validateCart({ showNotification: false });
      const activeItems = syncResult?.items || items;

      if (syncResult?.changed) {
        const msg =
          'Some items in your basket were updated or removed based on current farm availability. Please review your basket before placing the order.';
        setCheckoutError({ message: msg, items: [] });
        showToast('Some items in your cart were updated or removed.', 'warning');
        return;
      }

      if (activeItems.length === 0) {
        return;
      }

      const normalizedAddress = {
        ...shippingAddress,
        street: finalStreet,
        postalCode: shippingAddress.pincode,
        country: 'India',
        ...(shippingAddress.coordinates ? { coordinates: shippingAddress.coordinates } : {}),
      };

      const payload = {
        items: activeItems.map((i) => ({
          productId: i.productId,
          name: i.name,
          quantity: i.quantity,
        })),
        shippingAddress: normalizedAddress,
        ...(appliedCoupon?.code ? { couponCode: appliedCoupon.code } : {}),
        notes,
      };

      const saveProfileAddressIfRequested = async () => {
        if (selectedAddressId === 'new' && saveNewAddress) {
          try {
            await addAddress({
              ...normalizedAddress,
              isDefault: savedAddresses.length === 0,
            });
          } catch {
            // Order already placed; do not block navigation
          }
        }
      };

      if (paymentMethod === 'ONLINE') {
        const scriptReady = await loadRazorpayScript();
        if (!scriptReady || !window.Razorpay) {
          const msg = 'Payment failed, try again';
          setCheckoutError({ message: msg, items: [] });
          showToast(msg, 'error');
          setSubmitting(false);
          return;
        }

        const rzpData = await createRazorpayPaymentOrder(payload);
        let handled = false;

        const rzp = new window.Razorpay({
          key: rzpData.keyId,
          amount: rzpData.amount,
          currency: rzpData.currency || 'INR',
          name: 'GreenRoots Organic Market',
          description: `Order ${rzpData.order.orderNumber}`,
          order_id: rzpData.razorpayOrderId,
          prefill: {
            name: normalizedAddress.fullName || user?.name || '',
            email: user?.email || '',
            contact: `+91${normalizedAddress.phone}`,
          },
          theme: {
            color: '#1B4332',
          },
          handler: async (rzpResponse) => {
            handled = true;
            try {
              const verifiedOrder = await verifyRazorpayPayment({
                razorpay_order_id: rzpResponse.razorpay_order_id,
                razorpay_payment_id: rzpResponse.razorpay_payment_id,
                razorpay_signature: rzpResponse.razorpay_signature,
              });
              await saveProfileAddressIfRequested();
              clearCart();
              showToast(`Payment verified! Order ${verifiedOrder.orderNumber} placed.`);
              navigate(`/order-success/${verifiedOrder._id}`, {
                state: { order: verifiedOrder },
              });
            } catch (verifyErr) {
              const msg = 'Payment failed, try again';
              setCheckoutError({
                message: getApiErrorMessage(verifyErr, msg),
                items: [],
              });
              showToast(msg, 'error');
              setSubmitting(false);
            }
          },
          modal: {
            ondismiss: () => {
              if (!handled) {
                const msg = 'Payment failed, try again';
                setCheckoutError({ message: msg, items: [] });
                showToast(msg, 'error');
                setSubmitting(false);
              }
            },
          },
        });

        rzp.on('payment.failed', () => {
          if (!handled) {
            handled = true;
            const msg = 'Payment failed, try again';
            setCheckoutError({ message: msg, items: [] });
            showToast(msg, 'error');
            setSubmitting(false);
          }
        });

        keepSubmittingForModal = true;
        rzp.open();
        return;
      }

      const { data } = await api.post('/orders', {
        ...payload,
        paymentMethod: 'COD',
      });
      const createdOrder = data.data.order;

      await saveProfileAddressIfRequested();

      clearCart();
      showToast(`Order ${createdOrder.orderNumber} placed!`);
      navigate(`/order-success/${createdOrder._id}`, { state: { order: createdOrder } });
    } catch (err) {
      const message = getApiErrorMessage(err);
      const unavailableItems = err?.response?.data?.data?.unavailableItems || [];
      setCheckoutError({ message, items: unavailableItems });
      showToast(message, 'error');
    } finally {
      if (!keepSubmittingForModal) {
        setSubmitting(false);
      }
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <CheckoutStepper
        activeStep={
          shippingAddress.pincode &&
          INDIA_PINCODE_REGEX.test(shippingAddress.pincode) &&
          !pincodeError &&
          !stateMismatch
            ? 2
            : 1
        }
      />
      <h1 className="font-serif text-3xl font-bold text-forest dark:text-night-text mb-8">
        Farm-to-Door Checkout
      </h1>

      {checkoutError && (
        <div
          role="alert"
          className="mb-6 rounded-2xl border border-red-200 bg-red-50 dark:border-red-800/70 dark:bg-red-950/50 p-5 text-red-900 dark:text-red-100 space-y-3"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-red-600 dark:text-red-300 shrink-0 mt-0.5" />
            <div className="flex-1 space-y-2">
              <p className="font-semibold text-sm">{checkoutError.message}</p>
              {checkoutError.items?.length > 0 && (
                <ul className="list-disc pl-5 text-xs space-y-1 text-red-800 dark:text-red-200">
                  {checkoutError.items.map((item, idx) => (
                    <li key={`${item.productId || idx}`}>{item.message}</li>
                  ))}
                </ul>
              )}
              <div className="pt-1">
                <Link
                  to="/cart"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-red-700 text-white hover:bg-red-800 dark:bg-red-700 dark:hover:bg-red-600 text-xs font-semibold transition"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  Back to Cart
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}

      <form onSubmit={handlePlaceOrder} className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        <div className="lg:col-span-2 space-y-6">
          <div className="rounded-3xl bg-white dark:bg-night-surface border border-bark/10 dark:border-night-border p-6 shadow-sm space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-serif text-xl font-bold text-forest dark:text-night-text">
                  Delivery Details (India Only)
                </h2>
                <p className="text-xs text-bark/65 dark:text-night-muted">
                  Enter your 6-digit Indian pincode to verify delivery area and state
                </p>
              </div>
              <Link
                to="/profile"
                className="text-xs font-semibold text-forest hover:underline dark:text-night-accent"
              >
                Manage saved addresses
              </Link>
            </div>

            {savedAddresses.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs font-semibold text-bark/75 dark:text-night-muted">
                  Select a Saved Address
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {savedAddresses.map((addr) => {
                    const selected = selectedAddressId === addr._id;
                    return (
                      <button
                        key={addr._id}
                        type="button"
                        onClick={() => handleSelectSavedAddress(addr)}
                        className={`text-left p-3.5 rounded-2xl border transition space-y-1 ${
                          selected
                            ? 'border-forest bg-sage-soft/40 dark:border-night-accent dark:bg-emerald-950/60'
                            : 'border-bark/15 hover:bg-linen/60 dark:border-night-border dark:hover:bg-night-elevated'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1 text-xs font-bold text-forest dark:text-night-accent">
                            {addr.addressType === 'Work' ? (
                              <Briefcase className="w-3.5 h-3.5" />
                            ) : (
                              <Home className="w-3.5 h-3.5" />
                            )}
                            {addr.addressType || 'Home'}
                            {addr.isDefault ? ' · Default' : ''}
                          </span>
                          {selected && (
                            <Check className="w-4 h-4 text-forest dark:text-night-accent" />
                          )}
                        </div>
                        <p className="text-xs font-semibold text-forest dark:text-night-text truncate">
                          {addr.fullName}
                        </p>
                        <p className="text-[11px] text-bark/75 dark:text-night-muted line-clamp-2">
                          {addr.street}
                          {addr.locality ? `, ${addr.locality}` : ''}, {addr.city}, {addr.state} -{' '}
                          {addr.pincode}
                        </p>
                        <p className="text-[11px] text-bark/65 dark:text-night-muted">
                          +91 {addr.phone}
                        </p>
                      </button>
                    );
                  })}

                  <button
                    type="button"
                    onClick={handleChooseNewAddress}
                    className={`text-left p-3.5 rounded-2xl border border-dashed transition flex items-center justify-center gap-2 text-xs font-semibold ${
                      selectedAddressId === 'new'
                        ? 'border-forest bg-sage-soft/30 text-forest dark:border-night-accent dark:bg-emerald-950/40 dark:text-night-accent'
                        : 'border-bark/25 text-bark/75 hover:bg-linen/60 dark:border-night-border dark:text-night-muted dark:hover:bg-night-elevated'
                    }`}
                  >
                    <Plus className="w-4 h-4" /> Use a new address
                  </button>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-bark/75 dark:text-night-muted mb-1">
                  Full Name
                </label>
                <input
                  required
                  minLength={2}
                  value={shippingAddress.fullName}
                  onChange={(e) => handleField('fullName', e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-bark/75 dark:text-night-muted mb-1">
                  Indian Mobile Number (10 digits)
                </label>
                <div className="flex">
                  <span className="inline-flex items-center px-3 rounded-l-xl border border-r-0 border-bark/15 bg-linen/80 text-bark/80 text-sm font-semibold dark:border-night-border dark:bg-night-bg dark:text-night-muted">
                    +91
                  </span>
                  <input
                    type="tel"
                    required
                    inputMode="numeric"
                    maxLength={10}
                    value={shippingAddress.phone}
                    onChange={(e) =>
                      handleField('phone', sanitizeIndianPhoneInput(e.target.value))
                    }
                    placeholder="9876543210"
                    className={`${INPUT_CLASS} rounded-l-none`}
                  />
                </div>
              </div>

              <AddressAutocomplete
                flatNo={flatNo}
                onFlatNoChange={(val) => {
                  setFlatNo(val);
                  handleField('street', composeVerifiedStreet(val, streetArea));
                }}
                streetArea={streetArea}
                onStreetAreaChange={(val) => {
                  setStreetArea(val);
                  setIsAddressVerified(false);
                  setShowAddressVerifyError(false);
                  setShippingAddress((prev) => ({
                    ...prev,
                    street: composeVerifiedStreet(flatNo, val),
                    coordinates: undefined,
                  }));
                }}
                isAddressVerified={isAddressVerified}
                showVerifyError={showAddressVerifyError}
                onSelectSuggestion={(item) => {
                  const composedStreet = composeVerifiedStreet(flatNo, item.streetArea);
                  setStreetArea(item.streetArea);
                  setIsAddressVerified(true);
                  setShowAddressVerifyError(false);
                  setShippingAddress((prev) => ({
                    ...prev,
                    street: composedStreet,
                    city: item.city || prev.city,
                    state: item.state || prev.state,
                    pincode: item.pincode || prev.pincode,
                    locality: item.locality || prev.locality,
                    coordinates: item.coordinates || undefined,
                  }));
                }}
                inputClass={INPUT_CLASS}
              />

              <div>
                <label className="block text-xs font-semibold text-bark/75 dark:text-night-muted mb-1">
                  Landmark (optional)
                </label>
                <input
                  value={shippingAddress.landmark}
                  onChange={(e) => handleField('landmark', e.target.value)}
                  placeholder="Opposite Central Park"
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-bark/75 dark:text-night-muted mb-1">
                  Pincode (6 digits)
                </label>
                <input
                  required
                  inputMode="numeric"
                  maxLength={6}
                  value={shippingAddress.pincode}
                  onChange={(e) =>
                    handleField('pincode', e.target.value.replace(/\D/g, '').slice(0, 6))
                  }
                  placeholder="302001"
                  className={INPUT_CLASS}
                />
                {pincodeLoading && (
                  <p className="text-[11px] text-forest-light dark:text-night-accent mt-1">
                    Looking up Indian pincode...
                  </p>
                )}
                {pincodeError && (
                  <p className="text-[11px] font-medium text-red-600 dark:text-red-300 mt-1">
                    {pincodeError}
                  </p>
                )}
              </div>

              {pincodeInfo?.postOffices?.length > 0 && (
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-bark/75 dark:text-night-muted mb-1">
                    Post Office / Area
                  </label>
                  <select
                    value={shippingAddress.locality}
                    onChange={(e) => handleField('locality', e.target.value)}
                    className={INPUT_CLASS}
                  >
                    {pincodeInfo.postOffices.map((po) => (
                      <option key={po} value={po}>
                        {po}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-bark/75 dark:text-night-muted mb-1">
                  State / Union Territory
                </label>
                <select
                  required
                  value={shippingAddress.state}
                  onChange={(e) => handleField('state', e.target.value)}
                  className={INPUT_CLASS}
                >
                  <option value="">Select State / UT</option>
                  {INDIAN_STATES_AND_UTS.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
                {stateMismatch && (
                  <p className="text-[11px] font-medium text-red-600 dark:text-red-300 mt-1">
                    Selected state does not match pincode {shippingAddress.pincode} (
                    {pincodeInfo.state}).
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-bark/75 dark:text-night-muted mb-1">
                  City / District
                </label>
                <input
                  required
                  list="checkout-india-cities"
                  value={shippingAddress.city}
                  onChange={(e) => handleField('city', e.target.value)}
                  placeholder="Jaipur"
                  className={INPUT_CLASS}
                />
                <datalist id="checkout-india-cities">
                  {citySuggestions.map((c) => (
                    <option key={c} value={c} />
                  ))}
                </datalist>
              </div>

              <div>
                <label className="block text-xs font-semibold text-bark/75 dark:text-night-muted mb-1">
                  Address Type
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {ADDRESS_TYPES.map((type) => (
                    <button
                      key={type}
                      type="button"
                      onClick={() => handleField('addressType', type)}
                      className={`py-2.5 px-3 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 transition ${
                        shippingAddress.addressType === type
                          ? 'border-forest bg-sage-soft/50 text-forest dark:border-night-accent dark:bg-emerald-950/60 dark:text-night-accent'
                          : 'border-bark/15 text-bark/75 hover:bg-linen dark:border-night-border dark:text-night-muted dark:hover:bg-night-elevated'
                      }`}
                    >
                      {type === 'Work' ? (
                        <Briefcase className="w-3.5 h-3.5" />
                      ) : (
                        <Home className="w-3.5 h-3.5" />
                      )}
                      {type}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-bark/75 dark:text-night-muted mb-1">
                  Country
                </label>
                <div className="relative">
                  <MapPin className="w-4 h-4 text-forest-light dark:text-night-accent absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    readOnly
                    value="India"
                    className={`${INPUT_CLASS} pl-9 bg-linen/70 dark:bg-night-bg opacity-85 cursor-not-allowed font-medium`}
                  />
                </div>
              </div>
            </div>

            {selectedAddressId === 'new' && (
              <label className="inline-flex items-center gap-2 text-xs font-medium text-forest dark:text-night-text cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={saveNewAddress}
                  onChange={(e) => setSaveNewAddress(e.target.checked)}
                  className="rounded border-bark/30 dark:border-night-border"
                />
                Save this Indian delivery address to my profile
              </label>
            )}
          </div>

          <div className="rounded-3xl bg-white dark:bg-night-surface border border-bark/10 dark:border-night-border p-6 shadow-sm space-y-4">
            <h2 className="font-serif text-xl font-bold text-forest dark:text-night-text">
              Payment Method
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3" role="radiogroup" aria-label="Payment method">
              <label
                className={`p-4 rounded-2xl border text-left transition flex items-start gap-3 ${
                  !onlinePaymentEnabled
                    ? 'opacity-55 cursor-not-allowed border-bark/10 bg-linen/40 dark:border-night-border dark:bg-night-bg/50'
                    : paymentMethod === 'ONLINE'
                      ? 'cursor-pointer border-forest bg-sage-soft/40 dark:border-night-accent dark:bg-emerald-950/60'
                      : 'cursor-pointer border-bark/15 hover:bg-linen/60 dark:border-night-border dark:hover:bg-night-elevated'
                }`}
              >
                <input
                  type="radio"
                  name="paymentMethod"
                  value="ONLINE"
                  disabled={!onlinePaymentEnabled}
                  checked={paymentMethod === 'ONLINE'}
                  onChange={() => setPaymentMethod('ONLINE')}
                  className="mt-1 accent-forest dark:accent-night-accent"
                />
                <CreditCard className="w-5 h-5 text-forest dark:text-night-accent shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-semibold text-forest dark:text-night-text">
                    Pay Online
                  </p>
                  <p className="text-xs text-bark/65 dark:text-night-muted">
                    {onlinePaymentEnabled
                      ? 'Card, UPI, Net Banking, Wallets'
                      : 'Online payment unavailable (keys not configured)'}
                  </p>
                </div>
              </label>

              <label
                className={`p-4 rounded-2xl border text-left transition flex items-start gap-3 cursor-pointer ${
                  paymentMethod === 'COD'
                    ? 'border-forest bg-sage-soft/40 dark:border-night-accent dark:bg-emerald-950/60'
                    : 'border-bark/15 hover:bg-linen/60 dark:border-night-border dark:hover:bg-night-elevated'
                }`}
              >
                <input
                  type="radio"
                  name="paymentMethod"
                  value="COD"
                  checked={paymentMethod === 'COD'}
                  onChange={() => setPaymentMethod('COD')}
                  className="mt-1 accent-forest dark:accent-night-accent"
                />
                <Truck className="w-5 h-5 text-forest dark:text-night-accent shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-semibold text-forest dark:text-night-text">
                    Cash on Delivery
                  </p>
                  <p className="text-xs text-bark/65 dark:text-night-muted">
                    Pay when your crate arrives
                  </p>
                </div>
              </label>
            </div>

            {!onlinePaymentEnabled && (
              <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 dark:text-amber-200 dark:bg-amber-950/40 dark:border-amber-800/50 rounded-xl px-3.5 py-2">
                Online payment is currently unavailable because Razorpay test keys are not configured. You can complete checkout using Cash on Delivery.
              </p>
            )}

            <div>
              <label className="block text-xs font-semibold text-bark/75 dark:text-night-muted mb-1">
                Delivery Instructions (optional)
              </label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Leave crate on shaded front porch..."
                className={INPUT_CLASS}
              />
            </div>
          </div>
        </div>

        {/* Summary */}
        <div className="rounded-3xl bg-white dark:bg-night-surface border border-bark/10 dark:border-night-border p-6 shadow-sm space-y-4">
          <h2 className="font-serif text-xl font-bold text-forest dark:text-night-text">
            Harvest Crate
          </h2>
          <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1">
            {items.map((item) => (
              <div key={item.productId} className="flex justify-between text-xs gap-2">
                <span className="text-bark/80 dark:text-night-muted">
                  {item.quantity} × {item.name} ({formatCurrency(item.price)} / {item.unit})
                </span>
                <span className="font-semibold text-forest dark:text-night-text shrink-0">
                  {formatCurrency(item.price * item.quantity)}
                </span>
              </div>
            ))}
          </div>

          {/* Coupon Box */}
          <div className="border-t border-bark/10 dark:border-night-border pt-3 space-y-2.5">
            <label
              htmlFor="checkout-coupon-input"
              className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-forest-light dark:text-night-accent"
            >
              <Tag className="w-3.5 h-3.5" /> Promo Coupon
            </label>

            <div className="flex gap-2">
              <input
                id="checkout-coupon-input"
                type="text"
                value={couponInput}
                onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    applyCoupon(couponInput);
                  }
                }}
                placeholder="Enter code (e.g. WELCOME10)"
                disabled={applyingCoupon}
                className="flex-1 min-w-0 px-3 py-2 rounded-xl border border-bark/15 bg-cream/50 text-bark placeholder:text-bark/45 text-xs font-semibold uppercase focus:outline-none focus:ring-2 focus:ring-forest/30 dark:border-night-border dark:bg-night-elevated dark:text-night-text dark:placeholder:text-night-muted/60 dark:focus:ring-night-accent/40"
              />
              {appliedCoupon ? (
                <button
                  type="button"
                  onClick={handleRemoveCoupon}
                  className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl border border-red-200 bg-red-50 text-red-700 hover:bg-red-100 dark:border-red-800/70 dark:bg-red-950/50 dark:text-red-200 dark:hover:bg-red-900/50 text-xs font-semibold transition shrink-0"
                >
                  <X className="w-3.5 h-3.5" /> Remove
                </button>
              ) : (
                <button
                  type="button"
                  disabled={applyingCoupon || !couponInput.trim()}
                  onClick={() => applyCoupon(couponInput)}
                  className="px-4 py-2 rounded-xl bg-forest text-cream hover:bg-forest-light dark:bg-sage dark:text-forest-dark dark:hover:bg-sage-soft text-xs font-semibold disabled:opacity-50 transition shrink-0"
                >
                  {applyingCoupon ? 'Checking...' : 'Apply'}
                </button>
              )}
            </div>

            {couponFeedback && (
              <p
                role="status"
                className={`text-xs font-medium rounded-xl px-3 py-2 border ${
                  couponFeedback.type === 'success'
                    ? 'bg-sage-soft/50 border-sage/40 text-forest dark:bg-emerald-950/60 dark:border-emerald-800 dark:text-night-accent'
                    : 'bg-red-50 border-red-200 text-red-700 dark:bg-red-950/50 dark:border-red-800/70 dark:text-red-200'
                }`}
              >
                {couponFeedback.message}
              </p>
            )}

            {availableCoupons.length > 0 && (
              <div className="space-y-1.5 pt-1">
                <p className="text-[11px] font-semibold text-bark/75 dark:text-night-muted">
                  Available Coupons (tap to apply):
                </p>
                <div className="space-y-1.5 max-h-40 overflow-y-auto pr-0.5">
                  {availableCoupons.map((c) => {
                    const isApplied = appliedCoupon?.code === c.code;
                    const belowMin = c.minOrderAmount > 0 && totalEstimate < c.minOrderAmount;
                    return (
                      <button
                        key={c._id || c.code}
                        type="button"
                        disabled={applyingCoupon || c.alreadyUsed}
                        onClick={() => applyCoupon(c.code)}
                        className={`w-full text-left p-2.5 rounded-xl border text-xs transition ${
                          isApplied
                            ? 'border-forest bg-sage-soft/50 dark:border-night-accent dark:bg-emerald-950/60'
                            : c.alreadyUsed
                              ? 'border-bark/10 bg-linen/50 opacity-55 cursor-not-allowed dark:border-night-border dark:bg-night-bg/60'
                              : 'border-bark/15 bg-cream/60 hover:bg-linen dark:border-night-border dark:bg-night-elevated/70 dark:hover:bg-night-elevated'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold tracking-wide text-forest dark:text-night-accent">
                            {c.code}
                          </span>
                          <span className="text-[11px] font-semibold text-harvest dark:text-amber-300">
                            {c.alreadyUsed
                              ? 'Already used'
                              : isApplied
                                ? 'Applied'
                                : c.discountType === 'percent'
                                  ? `${c.discountValue}% off${
                                      c.maxDiscount ? ` (max ${formatCurrency(c.maxDiscount)})` : ''
                                    }`
                                  : `${formatCurrency(c.discountValue)} off`}
                          </span>
                        </div>
                        <p className="text-[11px] text-bark/70 dark:text-night-muted mt-0.5">
                          {c.description ||
                            (c.minOrderAmount > 0
                              ? `Min order ${formatCurrency(c.minOrderAmount)}`
                              : 'No minimum order')}
                          {belowMin && !c.alreadyUsed
                            ? ` · Add ${formatCurrency(c.minOrderAmount - totalEstimate)} more`
                            : ''}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          <div className="border-t border-bark/10 dark:border-night-border pt-3 space-y-2 text-sm">
            <div className="flex justify-between text-bark/75 dark:text-night-muted">
              <span>Subtotal</span>
              <span>{formatCurrency(subtotal)}</span>
            </div>
            <div className="flex justify-between text-forest-light dark:text-night-accent font-medium">
              <span>
                Discount{appliedCoupon?.code ? ` (${appliedCoupon.code})` : ''}
              </span>
              <span>
                {discountAmount > 0 ? `-${formatCurrency(discountAmount)}` : formatCurrency(0)}
              </span>
            </div>
            <div className="flex justify-between text-bark/75 dark:text-night-muted">
              <span>Shipping Fee</span>
              <span>{shippingEstimate === 0 ? 'Free' : formatCurrency(shippingEstimate)}</span>
            </div>
            <div className="flex justify-between text-bark/75 dark:text-night-muted">
              <span>Tax (8%)</span>
              <span>{formatCurrency(taxEstimate)}</span>
            </div>
            <div className="border-t border-bark/10 dark:border-night-border pt-2.5 flex justify-between font-bold text-base text-forest dark:text-night-text">
              <span>Total</span>
              <AnimatedCurrency
                value={finalTotal}
                formatter={formatCurrency}
                className="gr-price text-lg"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting || validating}
            className="w-full inline-flex items-center justify-center gap-2 py-3.5 rounded-full bg-terracotta text-cream hover:bg-terracotta-dark dark:bg-turmeric dark:text-night-bg dark:hover:bg-turmeric-glow font-semibold text-sm shadow-card hover:shadow-card-hover disabled:opacity-60 transition-all duration-200"
          >
            <CheckCircle2 className="w-4 h-4" />
            {validating
              ? 'Verifying Basket...'
              : submitting
                ? 'Placing Harvest Order...'
                : 'Place Harvest Order'}
          </button>

          <p className="text-[11px] text-center text-bark/75 dark:text-night-muted leading-relaxed">
            By placing this order, you agree to our{' '}
            <Link
              to="/terms"
              className="font-semibold underline text-forest hover:text-terracotta dark:text-night-accent dark:hover:text-turmeric transition"
            >
              Terms &amp; Conditions
            </Link>{' '}
            and{' '}
            <Link
              to="/refund-policy"
              className="font-semibold underline text-forest hover:text-terracotta dark:text-night-accent dark:hover:text-turmeric transition"
            >
              Refund Policy
            </Link>
            .
          </p>
        </div>
      </form>
    </div>
  );
}
