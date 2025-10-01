import { useAuth } from "@/hooks/use-auth";
import { UserSearchModal } from "../components/chat/user-search-modal";
import { useState } from "react";
import { ChatLayout } from "@/components/chat/chat-layout";

export default function HomePage() {
  const { user } = useAuth();
  const [isUserSearchOpen, setIsUserSearchOpen] = useState(false);

  if (!user?.IsProfileSetup) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-foreground mb-2">
            Setting up your profile...
          </h1>
          <p className="text-muted-foreground">
            Please complete your profile setup first.
          </p>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="h-screen bg-background">
        <ChatLayout onOpenUserSearch={() => setIsUserSearchOpen(true)} />
      </div>

      <UserSearchModal
        isOpen={isUserSearchOpen}
        onClose={() => setIsUserSearchOpen(false)}
      />
    </>
  );
}
