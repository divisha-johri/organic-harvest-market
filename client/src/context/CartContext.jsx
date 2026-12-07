import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { validateCartProducts } from '../services/api';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';

const LEGACY_CART_STORAGE_KEY = 'greenroots_cart';
const CART_STORAGE_PREFIX = 'greenroots_cart_';
const CART_VERSION = 2;
const CartContext = createContext(null);

function getCartStorageKey(userId) {
  return userId ? `${CART_STORAGE_PREFIX}${userId}` : null;
}

function normalizeCartItem(item) {
  if (!item || typeof item !== 'object') return null;
  const productId = item.productId || item._id || item.id || item.slug;
  if (!productId) return null;
  return {
    ...item,
    productId: String(productId),
    quantity: Math.max(1, Number(item.quantity) || 1),
  };
}

function readUserCart(userId) {
  const storageKey = getCartStorageKey(userId);
  if (!storageKey) return [];

  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return [];
    const parsed = JSON.parse(raw);

    // Clear legacy unversioned arrays or stale cart versions from older seeds
    if (
      Array.isArray(parsed) ||
      !parsed ||
      parsed.version !== CART_VERSION ||
      !Array.isArray(parsed.items)
    ) {
      localStorage.removeItem(storageKey);
      return [];
    }

    return parsed.items.map(normalizeCartItem).filter(Boolean);
  } catch {
    try {
      localStorage.removeItem(storageKey);
    } catch {
      // Ignore storage cleanup errors
    }
    return [];
  }
}

function writeUserCart(userId, nextItems) {
  const storageKey = getCartStorageKey(userId);
  if (!storageKey) return;
  try {
    localStorage.setItem(
      storageKey,
      JSON.stringify({ version: CART_VERSION, items: nextItems })
    );
  } catch {
    // Ignore storage quota errors
  }
}

export function CartProvider({ children }) {
  const { user } = useAuth();
  const userId = user?.id || user?._id || null;

  const [items, setItems] = useState(() => readUserCart(userId));
  const [validating, setValidating] = useState(false);
  const [lastAddedItem, setLastAddedItem] = useState(null);
  const miniCartTimerRef = useRef(null);
  const itemsRef = useRef(items);
  itemsRef.current = items;
  const userIdRef = useRef(userId);
  userIdRef.current = userId;
  const activeUserIdRef = useRef(userId);
  const { showToast } = useToast();

  // Clear legacy shared anonymous cart key if present
  useEffect(() => {
    try {
      localStorage.removeItem(LEGACY_CART_STORAGE_KEY);
    } catch {
      // Ignore storage cleanup errors
    }
  }, []);

  // Persist changes to the active user's localStorage cart
  useEffect(() => {
    if (!userId || activeUserIdRef.current !== userId) return;
    writeUserCart(userId, items);
  }, [items, userId]);

  const validateCart = useCallback(
    async ({ showNotification = true } = {}) => {
      const targetUserId = userIdRef.current;
      const currentItems = itemsRef.current;
      if (!targetUserId || currentItems.length === 0) {
        return { valid: true, changed: false, items: currentItems };
      }

      const productIds = Array.from(
        new Set(
          currentItems
            .map((item) => item.productId || item._id || item.id || item.slug)
            .filter(Boolean)
        )
      );

      if (productIds.length === 0) {
        setItems([]);
        if (showNotification) {
          showToast('Some items in your cart were updated or removed.', 'warning');
        }
        return { valid: true, changed: true, items: [] };
      }

      setValidating(true);
      try {
        const liveProducts = await validateCartProducts(productIds);
        const byKey = new Map();
        for (const product of liveProducts) {
          byKey.set(String(product._id), product);
          if (product.slug) {
            byKey.set(String(product.slug).toLowerCase(), product);
          }
        }

        const nextItems = [];
        let userVisibleChange = false;
        let stateDiffers = false;

        for (const item of currentItems) {
          const itemKey = String(item.productId || item._id || item.id || item.slug);
          const live = byKey.get(itemKey) || byKey.get(itemKey.toLowerCase());

          // Remove deleted, inactive, or completely out-of-stock products
          if (!live || live.isActive === false || live.stock <= 0) {
            userVisibleChange = true;
            stateDiffers = true;
            continue;
          }

          const cappedQty = Math.min(Math.max(1, item.quantity), live.stock);
          const resolvedFarm = live.farm?.name || item.farmName || 'Partner Farm';

          if (cappedQty !== item.quantity || live.price !== item.price) {
            userVisibleChange = true;
          }

          if (
            live._id !== item.productId ||
            live.name !== item.name ||
            live.price !== item.price ||
            live.unit !== item.unit ||
            live.imageUrl !== item.imageUrl ||
            resolvedFarm !== item.farmName ||
            live.stock !== item.stock ||
            cappedQty !== item.quantity
          ) {
            stateDiffers = true;
          }

          nextItems.push({
            productId: live._id,
            name: live.name,
            price: live.price,
            unit: live.unit,
            imageUrl: live.imageUrl,
            farmName: resolvedFarm,
            stock: live.stock,
            quantity: cappedQty,
          });
        }

        if (activeUserIdRef.current !== targetUserId) {
          return { valid: false, changed: false, items: [] };
        }

        if (stateDiffers) {
          itemsRef.current = nextItems;
          setItems(nextItems);
        }

        if (userVisibleChange && showNotification) {
          showToast('Some items in your cart were updated or removed.', 'warning');
        }

        return { valid: true, changed: userVisibleChange, items: nextItems };
      } catch {
        // Preserve cart on transient network errors; checkout submit still enforces server checks
        return { valid: false, changed: false, items: currentItems };
      } finally {
        setValidating(false);
      }
    },
    [showToast]
  );

  // Load user's persisted cart on login/mount, or clear in-memory cart on logout
  useEffect(() => {
    activeUserIdRef.current = userId;
    if (!userId) {
      itemsRef.current = [];
      setItems([]);
      return;
    }

    const savedItems = readUserCart(userId);
    itemsRef.current = savedItems;
    setItems(savedItems);

    if (savedItems.length > 0) {
      validateCart({ showNotification: true });
    }
  }, [userId, validateCart]);

  useEffect(() => {
    const handleLogoutCleanup = () => {
      if (miniCartTimerRef.current) clearTimeout(miniCartTimerRef.current);
      activeUserIdRef.current = null;
      itemsRef.current = [];
      setItems([]);
      setLastAddedItem(null);
    };
    window.addEventListener('greenroots:logout', handleLogoutCleanup);
    return () => {
      if (miniCartTimerRef.current) clearTimeout(miniCartTimerRef.current);
      window.removeEventListener('greenroots:logout', handleLogoutCleanup);
    };
  }, []);

  const dismissMiniCart = useCallback(() => {
    if (miniCartTimerRef.current) clearTimeout(miniCartTimerRef.current);
    setLastAddedItem(null);
  }, []);

  const addToCart = useCallback((product, quantity = 1, targetUserId = null) => {
    const effectiveUserId = targetUserId || userIdRef.current;
    if (!effectiveUserId) return false;

    const baseItems =
      effectiveUserId === activeUserIdRef.current
        ? itemsRef.current
        : readUserCart(effectiveUserId);

    const prodId = String(product._id || product.id || product.slug);
    const existing = baseItems.find((i) => i.productId === prodId);
    const nextItems = existing
      ? baseItems.map((i) =>
          i.productId === prodId
            ? {
                ...i,
                price: product.price,
                name: product.name,
                unit: product.unit,
                imageUrl: product.imageUrl,
                stock: product.stock,
                quantity: Math.min(i.quantity + quantity, product.stock),
              }
            : i
        )
      : [
          ...baseItems,
          {
            productId: prodId,
            name: product.name,
            price: product.price,
            unit: product.unit,
            imageUrl: product.imageUrl,
            farmName: product.farm?.name || 'Partner Farm',
            stock: product.stock,
            quantity: Math.min(quantity, product.stock),
          },
        ];

    writeUserCart(effectiveUserId, nextItems);
    itemsRef.current = nextItems;
    activeUserIdRef.current = effectiveUserId;
    setItems(nextItems);

    if (effectiveUserId === activeUserIdRef.current) {
      if (miniCartTimerRef.current) clearTimeout(miniCartTimerRef.current);
      setLastAddedItem({
        productId: prodId,
        name: product.name,
        price: product.price,
        unit: product.unit,
        imageUrl: product.imageUrl,
        quantity: Math.max(1, Number(quantity) || 1),
        timestamp: Date.now(),
      });
      miniCartTimerRef.current = setTimeout(() => {
        setLastAddedItem(null);
      }, 3800);
    }
    return true;
  }, []);

  const updateQuantity = useCallback((productId, quantity) => {
    if (quantity <= 0) {
      setItems((prev) => prev.filter((i) => i.productId !== productId));
      return;
    }
    setItems((prev) =>
      prev.map((i) =>
        i.productId === productId ? { ...i, quantity: Math.min(quantity, i.stock) } : i
      )
    );
  }, []);

  const removeFromCart = useCallback((productId) => {
    setItems((prev) => prev.filter((i) => i.productId !== productId));
  }, []);

  const clearCart = useCallback(() => {
    if (miniCartTimerRef.current) clearTimeout(miniCartTimerRef.current);
    setLastAddedItem(null);
    setItems([]);
  }, []);

  const subtotal = useMemo(
    () => items.reduce((sum, item) => sum + item.price * item.quantity, 0),
    [items]
  );

  const itemCount = useMemo(
    () => items.reduce((sum, item) => sum + item.quantity, 0),
    [items]
  );

  const shippingEstimate = subtotal === 0 || subtotal >= 50 ? 0 : 5.99;
  const taxEstimate = Math.round((subtotal * 0.08 + Number.EPSILON) * 100) / 100;
  const totalEstimate =
    Math.round((subtotal + shippingEstimate + taxEstimate + Number.EPSILON) * 100) / 100;

  const value = useMemo(
    () => ({
      items,
      validating,
      itemCount,
      subtotal,
      shippingEstimate,
      taxEstimate,
      totalEstimate,
      lastAddedItem,
      dismissMiniCart,
      addToCart,
      updateQuantity,
      removeFromCart,
      clearCart,
      validateCart,
    }),
    [
      items,
      validating,
      itemCount,
      subtotal,
      shippingEstimate,
      taxEstimate,
      totalEstimate,
      lastAddedItem,
      dismissMiniCart,
      addToCart,
      updateQuantity,
      removeFromCart,
      clearCart,
      validateCart,
    ]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
}
