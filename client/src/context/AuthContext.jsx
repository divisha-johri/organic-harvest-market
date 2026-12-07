import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import api, {
  addSavedAddress,
  clearStoredAuth,
  deleteSavedAddress,
  isServerUnreachableError,
  resetPasswordWithToken,
  setDefaultSavedAddress,
  setStoredToken,
  updateSavedAddress,
} from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadCurrentUser = useCallback(async () => {
    try {
      const { data } = await api.get('/auth/me');
      const fetchedUser = data?.data?.user || null;
      if (!fetchedUser) {
        clearStoredAuth();
        setUser(null);
      } else {
        setUser(fetchedUser);
      }
      setLoading(false);
    } catch (err) {
      if (isServerUnreachableError(err)) {
        // Keep token and retry silently if API is still warming up
        setTimeout(() => {
          loadCurrentUser();
        }, 3000);
        return;
      }
      clearStoredAuth();
      setUser(null);
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCurrentUser();
  }, [loadCurrentUser]);

  useEffect(() => {
    const handleUnauthorized = () => {
      clearStoredAuth();
      setUser(null);
    };
    window.addEventListener('greenroots:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('greenroots:unauthorized', handleUnauthorized);
  }, []);

  const login = useCallback(async (credentials) => {
    const { data } = await api.post('/auth/login', credentials);
    setStoredToken(data.data.token);
    setUser(data.data.user);
    return data.data.user;
  }, []);

  const register = useCallback(async (payload) => {
    const { data } = await api.post('/auth/register', payload);
    setStoredToken(data.data.token);
    setUser(data.data.user);
    return data.data.user;
  }, []);

  const loginWithGoogle = useCallback(async (credential) => {
    const { data } = await api.post('/auth/google', { credential });
    setStoredToken(data.data.token);
    setUser(data.data.user);
    return data.data.user;
  }, []);

  const completePasswordReset = useCallback(async (payload) => {
    const data = await resetPasswordWithToken(payload);
    setStoredToken(data.token);
    setUser(data.user);
    return data.user;
  }, []);

  const logout = useCallback(async () => {
    try {
      await api.post('/auth/logout');
    } catch {
      // Proceed with local auth and cart cleanup even if logout network call fails
    } finally {
      clearStoredAuth();
      setUser(null);
      window.dispatchEvent(new Event('greenroots:logout'));
    }
  }, []);

  const updateProfile = useCallback(async (payload) => {
    const { data } = await api.put('/auth/profile', payload);
    setUser(data.data.user);
    return data.data.user;
  }, []);

  const addAddress = useCallback(async (payload) => {
    const updatedUser = await addSavedAddress(payload);
    setUser(updatedUser);
    return updatedUser;
  }, []);

  const updateAddress = useCallback(async (addressId, payload) => {
    const updatedUser = await updateSavedAddress(addressId, payload);
    setUser(updatedUser);
    return updatedUser;
  }, []);

  const deleteAddress = useCallback(async (addressId) => {
    const updatedUser = await deleteSavedAddress(addressId);
    setUser(updatedUser);
    return updatedUser;
  }, []);

  const setDefaultAddress = useCallback(async (addressId) => {
    const updatedUser = await setDefaultSavedAddress(addressId);
    setUser(updatedUser);
    return updatedUser;
  }, []);

  const value = useMemo(
    () => ({
      user,
      loading,
      isAuthenticated: Boolean(user),
      isAdmin: user?.role === 'admin',
      login,
      register,
      loginWithGoogle,
      completePasswordReset,
      logout,
      updateProfile,
      addAddress,
      updateAddress,
      deleteAddress,
      setDefaultAddress,
      refreshUser: loadCurrentUser,
    }),
    [
      user,
      loading,
      login,
      register,
      loginWithGoogle,
      completePasswordReset,
      logout,
      updateProfile,
      addAddress,
      updateAddress,
      deleteAddress,
      setDefaultAddress,
      loadCurrentUser,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
