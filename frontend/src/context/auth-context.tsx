"use client";

import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import { useRouter, usePathname } from "next/navigation";
import { apiClient } from "@/lib/api-client";

export enum UserRole {
  ADMIN = "ADMIN",
  MANAGER = "MANAGER",
  EMPLOYEE = "EMPLOYEE",
}

export interface User {
  id: number;
  username: string;
  role: UserRole | string;
  is_active: boolean;
  force_password_change: boolean;
  employee?: {
    id: number;
    full_name: string;
    email: string;
    department: string;
    designation: string;
    status: string;
  };
}

interface AuthContextType {
  user: User | null;
  token: string | null;
  loading: boolean;
  login: (username: string, password: string) => Promise<{ force_password_change: boolean }>;
  logout: () => void;
  setUser: React.Dispatch<React.SetStateAction<User | null>>;
  isAuthenticated: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();
  const pathname = usePathname();

  const handleLogout = useCallback(() => {
    localStorage.removeItem("prm_token");
    localStorage.removeItem("prm_user");
    setToken(null);
    setUser(null);
    router.push("/login");
  }, [router]);

  useEffect(() => {
    // Session expiration event listener from api-client
    const handleSessionExpired = () => handleLogout();
    window.addEventListener("session-expired", handleSessionExpired);
    return () => window.removeEventListener("session-expired", handleSessionExpired);
  }, [handleLogout]);

  useEffect(() => {
    // Restore session on mount
    const savedToken = localStorage.getItem("prm_token");
    const savedUser = localStorage.getItem("prm_user");

    if (savedToken && savedUser) {
      setToken(savedToken);
      try {
        setUser(JSON.parse(savedUser));
      } catch (e) {
        localStorage.removeItem("prm_token");
        localStorage.removeItem("prm_user");
      }
    }
    setLoading(false);
  }, []);

  // Protect client routing safely without infinite loops
  useEffect(() => {
    if (loading) return;

    const isLoginRoute = pathname === "/login";
    const isForgotPasswordRoute = pathname === "/login/forgot-password";
    const isRootRoute = pathname === "/";
    const isChangePasswordRoute = pathname === "/login/change-password";

    if (!token && !isLoginRoute && !isForgotPasswordRoute) {
      router.push("/login");
      return;
    }

    if (token && user) {
      if (user.force_password_change && pathname !== "/login/change-password") {
        router.push("/login/change-password");
        return;
      }

      // If user is authenticated and trying to access /login or /
      if (isLoginRoute || isRootRoute) {
        if (user.force_password_change && isLoginRoute) {
          return; // Let them stay or it will be caught by the above check
        }

        const role = String(user.role).toUpperCase();
        if (role === "ADMIN") {
          router.push("/admin/users");
        } else if (role === "MANAGER") {
          router.push("/manager");
        } else {
          router.push("/employee");
        }
      }
    }
  }, [token, user, loading, pathname, router]);

  const login = async (username: string, password: string) => {
    setLoading(true);
    try {
      const response = await apiClient.post("/auth/login", { username, password });
      const { access_token, user: userData } = response.data;

      localStorage.setItem("prm_token", access_token);
      localStorage.setItem("prm_user", JSON.stringify(userData));

      setToken(access_token);
      setUser(userData);

      setLoading(false);
      return { force_password_change: userData.force_password_change };
    } catch (error: any) {
      setLoading(false);
      throw new Error(error.response?.data?.message || "Invalid credentials");
    }
  };

  return (
    <AuthContext.Provider value={{ user, token, loading, login, logout: handleLogout, setUser, isAuthenticated: !!token }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
