import { BrowserRouter, Routes, Route } from "react-router-dom";
import { QueryClientProvider } from "@tanstack/react-query";
import { queryClient } from "./lib/queryClient";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "./hooks/use-auth";
import { ChatProvider } from "./hooks/use-chat";
import { Toaster } from "@/components/ui/toaster";
import HomePage from "@/pages/home-page";
import NotFound from "@/pages/not-found";
import AuthPage from "@/pages/auth-page";
import ProfileSetupPage from "@/pages/profile-setup-page";
import EmailVerificationPage from "@/pages/email-verification-page";
import SettingsLayout from "./components/settings/settings-layout";
import { ProfileSettings } from "@/components/settings/profile-settings";
import { AccountSettings } from "@/components/settings/account-settings";
import { ProtectedRoute } from "./lib/protected-route";

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <AuthProvider>
          <ChatProvider>
            <Toaster />
            <BrowserRouter>
              <Routes>
                {/* Protected Home Page */}
                <Route
                  path="/"
                  element={<ProtectedRoute element={<HomePage />} />}
                />
                {/* Auth, Profile Setup, Email Verification */}
                <Route path="/auth" element={<AuthPage />} />
                <Route path="/profile-setup" element={<ProfileSetupPage />} />
                <Route path="/verify-email" element={<EmailVerificationPage />} />

                {/* Settings - Nested routes WITHOUT index redirect */}
                <Route path="/settings/*" element={<SettingsLayout />}>
                  {/* Removed the index redirect here */}
                  <Route path="profile" element={<ProfileSettings />} />
                  <Route path="account" element={<AccountSettings />} />
                </Route>

                {/* 404 Page */}
                <Route path="*" element={<NotFound />} />
              </Routes>
            </BrowserRouter>
          </ChatProvider>
        </AuthProvider>
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
