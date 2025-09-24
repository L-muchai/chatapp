import { createContext, ReactNode, useContext } from "react";
import {
  useQuery,
  useMutation,
  UseMutationResult,
} from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { queryClient } from "../lib/queryClient";

type AuthContextType = {
  user: User | null;
  isLoading: boolean;
  error: Error | null;
  loginMutation: UseMutationResult<LoginResponse, Error, LoginData>;
  logoutMutation: UseMutationResult<void, Error, void>;
  registerMutation: UseMutationResult<RegisterResponse, Error, RegisterData>;
};

type LoginData = {
  email: string;
  password: string;
};

type RegisterData = {
  email: string;
  password: string;
};

type LoginResponse = {
  token: string;
  user: User;
};

type RegisterResponse = {
  message: string;
};

type User = {
  id: number;
  email: string;
  username?: string;
  displayName?: string;
  verified?: boolean;
};

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:8080";

export const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const { toast } = useToast();

  // Fetch user if we already have a stored token
  const {
  data: user,
  error,
  isLoading,
} = useQuery<User | null, Error>({
  queryKey: ["user"],
  queryFn: async () => {
    const token = localStorage.getItem("token");
    if (!token) return null;

    const res = await fetch(`${API_URL}/auth/me`, {
      headers: { Authorization: `Bearer ${token}` }, // ✅
    });

    if (res.status === 401) return null; // ✅ if token is invalid/expired
    if (!res.ok) throw new Error("Failed to fetch user");
    return res.json();
  },
});


  // ---- LOGIN ----
  const loginMutation = useMutation<LoginResponse, Error, LoginData>({
    mutationFn: async (credentials) => {
      const res = await fetch(`${API_URL}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(credentials),
      });
      if (!res.ok) throw new Error((await res.json()).error || "Login failed");
      return res.json();
    },
    onSuccess: (data) => {
      localStorage.setItem("token", data.token);
      queryClient.setQueryData(["user"], data.user);
    },
    onError: (err) => {
      toast({
        title: "Login failed",
        description: err.message,
        variant: "destructive",
      });
    },
  });

  // ---- REGISTER ----
  const registerMutation = useMutation<RegisterResponse, Error, RegisterData>({
    mutationFn: async (credentials) => {
      const res = await fetch(`${API_URL}/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(credentials),
      });
      if (!res.ok)
        throw new Error((await res.json()).error || "Registration failed");
      return res.json();
    },
    onSuccess: () => {
      toast({
        title: "Registration successful",
        description: "Please check your email for an OTP.",
      });
    },
    onError: (err) => {
      toast({
        title: "Registration failed",
        description: err.message,
        variant: "destructive",
      });
    },
  });

  // ---- LOGOUT ----
  const logoutMutation = useMutation<void, Error, void>({
    mutationFn: async () => {
      localStorage.removeItem("token");
    },
    onSuccess: () => {
      queryClient.setQueryData(["user"], null);
    },
    onError: (err) => {
      toast({
        title: "Logout failed",
        description: err.message,
        variant: "destructive",
      });
    },
  });

  return (
    <AuthContext.Provider
      value={{
        user: user ?? null,
        isLoading,
        error,
        loginMutation,
        logoutMutation,
        registerMutation,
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
