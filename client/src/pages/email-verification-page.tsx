import { useEffect, useState } from "react";
import { useLocation } from "wouter";
import { useAuth } from "@/hooks/use-auth";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { MailCheck } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function EmailVerificationPage() {
  const [, setLocation] = useLocation();
  const { user } = useAuth();
  const { toast } = useToast();
  const [otpCode, setOtpCode] = useState("");

  // ✅ Redirect if user is not supposed to be here
  useEffect(() => {
    if (!user) {
      setLocation("/auth");
    } else if (user.isEmailVerified) {
      if (!user.isProfileSetup) {
        setLocation("/profile-setup");
      } else {
        setLocation("/");
      }
    }
  }, [user, setLocation]);

  const verifyEmailMutation = useMutation({
    mutationFn: async () => {
      if (!user) throw new Error("User not found");
      const res = await apiRequest("POST", "/api/verify-otp", {
        email: user.email,
        code: otpCode,
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Failed to verify email");
      }
      return await res.json();
    },
    onSuccess: () => {
      toast({
        title: "Email verified successfully!",
        description: "You can now set up your profile.",
      });
      setLocation("/profile-setup");
    },
    onError: (error: Error) => {
      toast({
        title: "Verification failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  if (!user || user.isEmailVerified) return null;

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-blue-50 to-indigo-100">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-green-500 rounded-2xl mb-4">
            <MailCheck className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-3xl font-bold text-foreground">Verify Your Email</h1>
          <p className="text-muted-foreground mt-2">
            Enter the 6-digit OTP sent to{" "}
            <span className="font-medium">{user.email}</span>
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
              onClick={() => setLocation("/auth")}
            >
              Back to Sign In
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
