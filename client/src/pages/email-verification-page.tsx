// email-verification-page.tsx
import { useEffect, useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "@/hooks/use-auth";
import { useMutation } from "@tanstack/react-query";
import { queryClient } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { MailCheck } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function EmailVerificationPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  const { toast } = useToast();
  const [otpCode, setOtpCode] = useState("");
  const [email, setEmail] = useState<string | null>(null);
  const [isVerifying, setIsVerifying] = useState(false);

  // Initialize email on mount
  useEffect(() => {
    console.log("EmailVerificationPage mounted. Current user:", user);
    console.log("Current pathname:", location.pathname);

    // Only redirect if we're actually on the email verification page
    if (user && user.Verified && !user.IsProfileSetup && location.pathname === "/verify-email") {
      console.log("User already verified. Redirecting to /profile-setup");
      navigate("/profile-setup");
      return;
    }

    const registrationEmail = localStorage.getItem("registrationEmail");
    if (registrationEmail) {
      setEmail(registrationEmail);
      console.log("Loaded registration email from localStorage:", registrationEmail);
    } else if (!user && location.pathname === "/verify-email") {
      console.log("No user and no registration email. Redirecting to /auth");
      navigate("/auth");
    }
  }, [user, navigate, location.pathname]);

  // OTP verification mutation
  const verifyEmailMutation = useMutation({
    mutationFn: async () => {
      console.log("Starting OTP verification for email:", email, "code:", otpCode);
      if (!email) throw new Error("Email not found");

      const API_URL = import.meta.env.VITE_API_URL || "http://localhost:8080";
      const res = await fetch(`${API_URL}/auth/verify-otp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, code: otpCode }),
      });

      if (!res.ok) {
        const err = await res.json();
        console.error("OTP verification failed:", err);
        throw new Error(err.error || "Failed to verify email");
      }

      const data = await res.json();
      console.log("OTP verification response:", data);
      return data; // { message, token }
    },
    onMutate: () => setIsVerifying(true),
    onSuccess: async (data: { message: string; token: string }) => {
      console.log("OTP verification successful:", data);
      localStorage.setItem("token", data.token);
      console.log("Token saved to localStorage");

      try {
        const API_URL = import.meta.env.VITE_API_URL || "http://localhost:8080";
        const userRes = await fetch(`${API_URL}/auth/me`, {
          headers: { Authorization: `Bearer ${data.token}` },
        });

        if (!userRes.ok) throw new Error("Failed to fetch user");

        const userData = await userRes.json();
        console.log("Fetched user data after verification:", userData);

        queryClient.setQueryData(["user"], userData);
        setEmail(userData.email);
        localStorage.removeItem("registrationEmail");
        console.log("Removed registrationEmail from localStorage");

        console.log("Navigating to /profile-setup after verification");
        navigate("/profile-setup", { replace: true }); // Use replace to avoid going back to verification page
      } catch (err) {
        console.error("Error fetching user after OTP verification:", err);
        toast({
          title: "Error",
          description: "Failed to fetch user after verification",
          variant: "destructive",
        });
        setIsVerifying(false);
      }
    },
    onError: (error: Error) => {
      console.error("OTP verification error:", error);
      toast({
        title: "Verification failed",
        description: error.message,
        variant: "destructive",
      });
      setIsVerifying(false);
    },
  });

  // Show loading screen if no email yet or while verifying
  if (!email || isVerifying) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-blue-50 to-indigo-100">
        <div className="text-center">
          <p className="text-muted-foreground">
            {isVerifying ? "Verifying..." : "Loading..."}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-blue-50 to-indigo-100">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-green-500 rounded-2xl mb-4">
            <MailCheck className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-3xl font-bold text-foreground">Verify Your Email</h1>
          <p className="text-muted-foreground mt-2">
            Enter the 6-digit OTP sent to <span className="font-medium">{email}</span>
          </p>
        </div>

        <Card className="border border-border shadow-lg">
          <CardContent className="pt-6 space-y-4">
            <div>
              <Label htmlFor="otp">OTP Code</Label>
              <Input
                id="otp"
                type="text"
                inputMode="numeric"
                maxLength={6}
                placeholder="Enter OTP"
                value={otpCode}
                onChange={(e) => setOtpCode(e.target.value)}
              />
            </div>
            <Button
              className="w-full"
              onClick={() => verifyEmailMutation.mutate()}
              disabled={verifyEmailMutation.isPending || otpCode.length !== 6}
            >
              {verifyEmailMutation.isPending ? "Verifying..." : "Verify Email"}
            </Button>
            <Button
              variant="outline"
              className="w-full"
              onClick={() => {
                console.log("User clicked Back to Sign In");
                navigate("/auth");
              }}
            >
              Back to Sign In
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}