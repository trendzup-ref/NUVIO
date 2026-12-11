import { useCallback, useEffect, useState } from "react";
import { authApi, getApiErrorMessage } from "../api/adminApi";
import { AuthContext } from "./contextObjects";

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchCurrentUser = useCallback(async () => {
    try {
      const res = await authApi.getCurrentUser();
      if (res?.success && res?.data) {
        setUser(res.data);
      } else {
        setUser(null);
      }
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  const refreshUser = useCallback(async () => {
    setLoading(true);
    await fetchCurrentUser();
  }, [fetchCurrentUser]);

  useEffect(() => {
    void Promise.resolve().then(fetchCurrentUser);
  }, [fetchCurrentUser]);

  const login = async (email, password) => {
    const res = await authApi.login({ email, password });
    if (res?.success && res?.data) {
      setUser(res.data);
      return res.data;
    }
    throw new Error(res?.message || "Login failed");
  };

  const logout = async () => {
    try {
      await authApi.logout();
    } catch (error) {
      console.error("Logout error:", getApiErrorMessage(error));
    } finally {
      setUser(null);
    }
  };

  const value = {
    user,
    loading,
    isAuthenticated: Boolean(user),
    isAdmin: user?.role === "admin",
    login,
    logout,
    refreshUser,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
