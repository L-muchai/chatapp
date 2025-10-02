// settings-layout.tsx
import { useIsMobile } from "@/hooks/use-mobile";
import { Outlet, useNavigate } from "react-router-dom";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export default function SettingsLayout() {
  const isMobile = useIsMobile();
  const navigate = useNavigate();

  if (isMobile) {
    // On mobile: show menu or active section only
    const path = window.location.pathname;
    if (path === "/settings" || path === "/settings/") {
      return (
        <div className="min-h-screen flex flex-col bg-background p-4">
          <Card>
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
    // Show the selected content
    return (
      <div className="min-h-screen bg-background flex flex-col">
        <div className="p-2">
          <Button variant="ghost" size="sm" onClick={() => navigate("/settings")}>
            Back
          </Button>
        </div>
        <div className="flex-1 p-4">
          <Outlet />
        </div>
      </div>
    );
  }

  // Desktop: sidebar and content side by side
  return (
    <div className="min-h-screen bg-background flex">
      <Card className="w-64 m-8 mt-12">
        <CardContent className="p-4 space-y-2">
          <Button className="w-full" onClick={() => navigate("/settings/profile")}>
            Profile
          </Button>
          <Button className="w-full" onClick={() => navigate("/settings/account")}>
            Account & Security
          </Button>
        </CardContent>
      </Card>
      <div className="flex-1 m-8 mt-12">
        <Outlet />
      </div>
    </div>
  );
}
