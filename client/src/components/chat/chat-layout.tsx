// ChatLayout.tsx
import { ChatSidebar } from "./chat-sidebar";
import { ChatArea } from "./chat-area";
import { useChat } from "@/hooks/use-chat";
import { useIsMobile } from "@/hooks/use-mobile";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { MoreVertical } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export function ChatLayout({ onOpenUserSearch }: { onOpenUserSearch: () => void }) {
  const { activeChat, setActiveChat } = useChat();
  const isMobile = useIsMobile();

  if (isMobile) {
    // --- MOBILE MODE ---
    if (activeChat) {
      return (
        <div className="flex flex-col h-full">
          {/* Back button in chat header */}
          <div className="p-2 border-b border-border bg-card">
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={() => setActiveChat(null)}
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back
            </Button>
          </div>
          <ChatArea />
        </div>
      );
    }

    return <ChatSidebar onOpenUserSearch={onOpenUserSearch} />;
  }

  // --- DESKTOP MODE ---
  return (
    <div className="flex h-full">
      <ChatSidebar onOpenUserSearch={onOpenUserSearch} />
      <ChatArea />
    </div>
  );
}
