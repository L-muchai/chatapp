import { ReactElement } from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "@/hooks/use-auth";
import { Loader2 } from "lucide-react";

interface ProtectedRouteProps {
  element: ReactElement;
}

export function ProtectedRoute({ element }: ProtectedRouteProps) {
  const { user, isLoading } = useAuth();

  console.log("ProtectedRoute - user:", user, "isLoading:", isLoading);

  // Show loading state while checking authentication
  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin text-border" />
      </div>
    );
  }

  // If no user is logged in, redirect to auth page
  if (!user) {
    console.log("No user found, redirecting to /auth");
    return <Navigate to="/auth" replace />;
  }

  // If user is not verified, redirect to email verification
  if (!user.Verified) {
    console.log("User not verified, redirecting to /verify-email");
    return <Navigate to="/verify-email" replace />;
  }

  // If user doesn't have username/displayName, redirect to profile setup
  if (!user.Username && !user.displayName) {
    console.log("User needs to complete profile, redirecting to /profile-setup");
    return <Navigate to="/profile-setup" replace />;
  }

  // User is authenticated and verified, render the protected component
  console.log("User is authenticated and verified, rendering protected component");
  return element;
}