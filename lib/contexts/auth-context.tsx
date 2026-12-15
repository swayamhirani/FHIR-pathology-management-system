"use client";

import React, { createContext, useContext, useState, useEffect } from "react";

export type PortalRole = "patient" | "doctor" | "lab";

export interface AuthUser {
  id: string;
  email: string;
  username: string;
  name: string;
  role: PortalRole;
  fhirId: string;
  patientId?: string | null;
  practitionerId?: string | null;
  organizationId?: string | null;
  phone?: string;
  age?: string;
  gender?: string;
  address?: string;
  complaint?: string;
  medicalHistory?: string;
  generatedPassword?: string;
}

interface AuthContextType {
  user: AuthUser | null;
  token: string | null;
  isLoading: boolean;
  login: (userData: AuthUser & { role: string }, token: string) => void;
  logout: () => void;
  updateUser: (partial: Partial<AuthUser>) => void;
  isAuthenticated: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function normalizeRole(role: string): PortalRole {
  if (role === "doctor") return "doctor";
  if (role === "lab" || role === "lab_tech") return "lab";
  return "patient";
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const savedUser = localStorage.getItem("currentUser");
    const savedToken = localStorage.getItem("accessToken");
    if (savedUser && savedToken) {
      try {
        const parsed = JSON.parse(savedUser);
        setUser({ ...parsed, role: normalizeRole(parsed.role) });
        setToken(savedToken);
      } catch {
        localStorage.removeItem("currentUser");
        localStorage.removeItem("accessToken");
      }
    }
    setIsLoading(false);
  }, []);

  const login = (userData: AuthUser & { role: string }, authToken: string) => {
    const normalized: AuthUser = {
      ...userData,
      role: normalizeRole(userData.role),
    };
    setUser(normalized);
    setToken(authToken);
    localStorage.setItem("currentUser", JSON.stringify(normalized));
    localStorage.setItem("accessToken", authToken);
  };

  const updateUser = (partial: Partial<AuthUser>) => {
    setUser((prev) => {
      if (!prev) return prev;
      const next = { ...prev, ...partial };
      localStorage.setItem("currentUser", JSON.stringify(next));
      return next;
    });
  };

  const logout = () => {
    setUser(null);
    setToken(null);
    localStorage.removeItem("currentUser");
    localStorage.removeItem("accessToken");
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isLoading,
        login,
        logout,
        updateUser,
        isAuthenticated: !!user,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
