// auth-page.tsx

import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/use-auth";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { MessageCircle, Eye, EyeOff } from "lucide-react";

interface RegisterFormData {
  email: string;
  password: string;
  confirmPassword: string;
}

interface LoginFormData {
  email: string;
  password: string;
}

export default function AuthPage() {
  const navigate = useNavigate();
  const { user, loginMutation, registerMutation } = useAuth();
  const [isLoginMode, setIsLoginMode] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Redirect if already authenticated - use more specific dependencies to avoid infinite loops
  useEffect(() => {
    if (user) {
      if (!user.Verified) {
        // Only redirect unverified users to email verification page
        navigate("/verify-email");
      } else if (user.Username) {
        // Already verified and profile setup done → go to home
        navigate("/");
      }
      // Otherwise, let them stay on AuthPage or be redirected after verification
    }
  }, [user?.ID, user?.Verified, user?.Username, navigate]);


  const loginForm = useForm<LoginFormData>({
    defaultValues: { email: "", password: "" },
  });

  const registerForm = useForm<RegisterFormData>({
    defaultValues: { email: "", password: "", confirmPassword: "" },
  });

  const onLogin = (data: LoginFormData) => {
    console.log("Starting login process with:", data);
    loginMutation.mutate(data);
  };

  const onRegister = (data: RegisterFormData) => {
    if (data.password !== data.confirmPassword) {
      alert("Passwords do not match");
      return;
    }
    const { confirmPassword, ...registerData } = data;
    
    console.log("Starting registration process...");
    localStorage.setItem("registrationEmail", registerData.email);
    
    registerMutation.mutate(registerData, {
      onSuccess: () => {
        console.log("Registration successful, navigating to verify-email");
        navigate("/verify-email");
      },
      onError: () => {
        // Only clean up localStorage, don't show toast (handled in use-auth.tsx)
        localStorage.removeItem("registrationEmail");
      }
    });
  };

  // Removed duplicate useEffect - navigation is handled in onRegister callback

  if (user) return null; // Prevent flash while redirecting

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-blue-50 to-indigo-100">
      <div className="w-full max-w-4xl grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Hero Section */}
        <div className="hidden lg:flex flex-col justify-center space-y-6 text-center lg:text-left">
          <div className="inline-flex items-center justify-center lg:justify-start">
            <div className="w-16 h-16 bg-primary rounded-2xl flex items-center justify-center">
              <MessageCircle className="w-8 h-8 text-primary-foreground" />
            </div>
          </div>
          <div>
            <h1 className="text-4xl font-bold text-foreground mb-4">ChatApp</h1>
            <p className="text-xl text-muted-foreground mb-6">
              Secure real-time messaging with read receipts and user search
            </p>
            <div className="space-y-4 text-left">
              <div className="flex items-center space-x-3">
                <div className="w-2 h-2 bg-primary rounded-full"></div>
                <span className="text-muted-foreground">End-to-end encrypted messages</span>
              </div>
              <div className="flex items-center space-x-3">
                <div className="w-2 h-2 bg-primary rounded-full"></div>
                <span className="text-muted-foreground">Real-time delivery and read receipts</span>
              </div>
              <div className="flex items-center space-x-3">
                <div className="w-2 h-2 bg-primary rounded-full"></div>
                <span className="text-muted-foreground">Find friends by username</span>
              </div>
            </div>
          </div>
        </div>

        {/* Auth Form */}
        <div className="flex flex-col justify-center">
          <div className="lg:hidden text-center mb-8">
            <div className="inline-flex items-center justify-center w-16 h-16 bg-primary rounded-2xl mb-4">
              <MessageCircle className="w-8 h-8 text-primary-foreground" />
            </div>
            <h1 className="text-3xl font-bold text-foreground">ChatApp</h1>
            <p className="text-muted-foreground mt-2">Secure real-time messaging</p>
          </div>

          <Card className="border border-border shadow-lg">
            <CardHeader>
              <div className="flex border-b border-border">
                <button
                  className={`flex-1 py-3 text-sm font-medium transition-colors ${
                    isLoginMode
                      ? "text-primary border-b-2 border-primary"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                  onClick={() => setIsLoginMode(true)}
                  disabled={registerMutation.isPending}
                >
                  Sign In
                </button>
                <button
                  className={`flex-1 py-3 text-sm font-medium transition-colors ${
                    !isLoginMode
                      ? "text-primary border-b-2 border-primary"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                  onClick={() => setIsLoginMode(false)}
                  disabled={registerMutation.isPending}
                >
                  Sign Up
                </button>
              </div>
            </CardHeader>
            <CardContent>
              {isLoginMode ? (
                <form onSubmit={loginForm.handleSubmit(onLogin)} className="space-y-4">
                  <div>
                    <Label htmlFor="login-email">Email</Label>
                    <Input
                      id="login-email"
                      type="email"
                      placeholder="Enter your email"
                      {...loginForm.register("email")}
                    />
                  </div>
                  <div>
                    <Label htmlFor="login-password">Password</Label>
                    <div className="relative">
                      <Input
                        id="login-password"
                        type={showPassword ? "text" : "password"}
                        placeholder="Enter your password"
                        {...loginForm.register("password")}
                      />
                      <button
                        type="button"
                        className="absolute right-3 top-1/2 transform -translate-y-1/2 text-muted-foreground hover:text-foreground"
                        onClick={() => setShowPassword(!showPassword)}
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                  <Button type="submit" className="w-full" disabled={loginMutation.isPending}>
                    {loginMutation.isPending ? "Signing In..." : "Sign In"}
                  </Button>
                </form>
              ) : (
                <form onSubmit={registerForm.handleSubmit(onRegister)} className="space-y-4">
                  <div>
                    <Label htmlFor="register-email">Email</Label>
                    <Input
                      id="register-email"
                      type="email"
                      placeholder="Enter your email"
                      {...registerForm.register("email")}
                    />
                  </div>
                  <div>
                    <Label htmlFor="register-password">Password</Label>
                    <div className="relative">
                      <Input
                        id="register-password"
                        type={showPassword ? "text" : "password"}
                        placeholder="Create a password"
                        {...registerForm.register("password")}
                      />
                      <button
                        type="button"
                        className="absolute right-3 top-1/2 transform -translate-y-1/2 text-muted-foreground hover:text-foreground"
                        onClick={() => setShowPassword(!showPassword)}
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                  <div>
                    <Label htmlFor="confirm-password">Confirm Password</Label>
                    <div className="relative">
                      <Input
                        id="confirm-password"
                        type={showConfirmPassword ? "text" : "password"}
                        placeholder="Confirm your password"
                        {...registerForm.register("confirmPassword")}
                      />
                      <button
                        type="button"
                        className="absolute right-3 top-1/2 transform -translate-y-1/2 text-muted-foreground hover:text-foreground"
                        onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      >
                        {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                  <Button type="submit" className="w-full" disabled={registerMutation.isPending}>
                    {registerMutation.isPending ? "Creating Account..." : "Sign Up"}
                  </Button>
                </form>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}