import { useAuth } from "@/hooks/use-auth";
import { ChatSidebar } from "../components/chat/chat-sidebar";
import { ChatArea } from "../components/chat/chat-area";
import { UserSearchModal } from "../components/chat/user-search-modal";
import { useState } from "react";

export default function HomePage() {
  const { user } = useAuth();
  const [isUserSearchOpen, setIsUserSearchOpen] = useState(false);

  if (!user?.isProfileSetup) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-foreground mb-2">Setting up your profile...</h1>
          <p className="text-muted-foreground">Please complete your profile setup first.</p>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="h-screen flex bg-background">
        <ChatSidebar onOpenUserSearch={() => setIsUserSearchOpen(true)} />
        <ChatArea />
      </div>
      
      <UserSearchModal 
        isOpen={isUserSearchOpen} 
        onClose={() => setIsUserSearchOpen(false)} 
      />
    </>
  );
}
