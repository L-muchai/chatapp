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

export type User = {
  id: number;
  email: string;
  Username?: string;
  displayName?: string;
  Verified?: boolean;
  IsProfileSetup?: boolean;
  bio?: string;
  avatar?: string;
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
      console.log("Login API call starting...");
      const res = await fetch(`${API_URL}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(credentials),
      });
      if (!res.ok) throw new Error((await res.json()).error || "Login failed");
      const data = await res.json();
      console.log("Login API response:", data);
      return data;
    },
    onSuccess: async (data) => {
      console.log("Login successful, storing token:", data);
      localStorage.setItem("token", data.token);
      
      // Fetch user data after login since backend doesn't return user object
      try {
        console.log("Fetching user data after login...");
        const userRes = await fetch(`${API_URL}/auth/me`, {
          headers: { Authorization: `Bearer ${data.token}` },
        });
        
        if (userRes.ok) {
          const userData = await userRes.json();
          console.log("User data fetched:", userData);
          queryClient.setQueryData(["user"], userData);
        } else {
          console.error("Failed to fetch user data after login");
        }
      } catch (error) {
        console.error("Error fetching user data:", error);
      }
    },
    onError: (err) => {
      console.error("Login error:", err);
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
      console.log("Sending registration request to API with:", credentials);
      console.log("API_URL:", API_URL);
      console.log("Request body:", JSON.stringify(credentials));
      
      const res = await fetch(`${API_URL}/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(credentials),
      });
      
      console.log("Response status:", res.status);
      console.log("Response headers:", Object.fromEntries(res.headers.entries()));
      
      // Log the raw response text first
      const responseText = await res.text();
      console.log("Raw response text:", responseText);
      
      if (!res.ok) {
        let errorMessage = "Registration failed";
        try {
          const errorData = JSON.parse(responseText);
          console.log("Parsed error data:", errorData);
          errorMessage = errorData.error || errorMessage;
        } catch (e) {
          console.error("Failed to parse error response:", e);
        }
        throw new Error(errorMessage);
      }
      
      // Parse successful response
      try {
        return JSON.parse(responseText);
      } catch (e) {
        console.error("Failed to parse success response:", e);
        throw new Error("Invalid response from server");
      }
    },
    onSuccess: () => {
      console.log("registerMutation onSuccess triggered");
      toast({
        title: "Registration successful",
        description: "Please check your email for an OTP.",
      });
      // Removed the token fetching part - let the component handle navigation
    },
    onError: (err) => {
      console.error("Registration error:", err);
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