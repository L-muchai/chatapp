// settings-layout.tsx
import { useIsMobile } from "@/hooks/use-mobile";
import { Outlet, useNavigate } from "react-router-dom";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react"; // <-- icon import

export default function SettingsLayout() {
  const isMobile = useIsMobile();
  const navigate = useNavigate();

  // Header with back icon
  const Header = () => (
    <div className="flex items-center gap-2 p-4 border-b border-gray-200 bg-background">
      <Button
        variant="ghost"
        size="sm"
        onClick={() => navigate("/")}
        className="p-1"
        aria-label="Back to homepage"
      >
        <ArrowLeft className="w-5 h-5" />
      </Button>
      <h1 className="text-xl font-semibold">Settings</h1>
    </div>
  );

  if (isMobile) {
    const path = window.location.pathname;

    if (path === "/settings" || path === "/settings/") {
      return (
        <div className="min-h-screen flex flex-col bg-background p-4">
          <Header />
          <Card className="mt-4">
            <CardContent className="space-y-4 p-6">
              <Button
                className="w-full"
                onClick={() => navigate("/settings/profile")}
                data-testid="mobile-menu-profile"
              >
                Profile
              </Button>
              <Button
                className="w-full"
                onClick={() => navigate("/settings/account")}
                data-testid="mobile-menu-account"
              >
                Account & Security
              </Button>
            </CardContent>
          </Card>
        </div>
      );
    }

    return (
      <div className="min-h-screen bg-background flex flex-col">
        <Header />
        <div className="p-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate("/settings")}
          >
            Back to menu
          </Button>
        </div>
        <div className="flex-1 p-4">
          <Outlet />
        </div>
      </div>
    );
  }

  // Desktop layout
  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Header />
      <div className="flex flex-1">
        <Card className="w-64 m-8 mt-4">
          <CardContent className="p-4 space-y-2">
            <Button className="w-full" onClick={() => navigate("/settings/profile")}>
              Profile
            </Button>
            <Button className="w-full" onClick={() => navigate("/settings/account")}>
              Account & Security
            </Button>
          </CardContent>
        </Card>
        <div className="flex-1 m-8 mt-4">
          <Outlet />
        </div>
      </div>
    </div>
  );
}
