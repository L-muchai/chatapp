import { useAuth } from "@/hooks/use-auth";
import { useChat } from "@/hooks/use-chat";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Settings, LogOut, Search, Plus, MessageCircle } from "lucide-react";
import { useState } from "react";
import { format, formatDistanceToNow, isToday, isYesterday } from "date-fns";
import { safeFormatDate } from "@/utils/date";

interface ChatSidebarProps {
  onOpenUserSearch: () => void;
}

export function ChatSidebar({ onOpenUserSearch }: ChatSidebarProps) {
  const { user, logoutMutation } = useAuth();
  const { chats, activeChat, setActiveChat } = useChat();
  const [searchQuery, setSearchQuery] = useState("");

  const getOtherUser = (chat: any) => {
    // Try both 'id' and 'ID' properties and use strict equality
    const currentUserId = user?.ID;
    const user1Id = chat.user1.ID || chat.user1.id;
    const user2Id = chat.user2.ID || chat.user2.id;
    
    return user1Id === currentUserId ? chat.user2 : chat.user1;
  };

  const getLastMessage = (chat: any) => chat.messages?.[0] || null;

  const filteredChats = chats.filter(chat => {
    const otherUser = getOtherUser(chat);
    return (
      otherUser.DisplayName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      otherUser.Username?.toLowerCase().includes(searchQuery.toLowerCase())
    );
  });

  return (
    <div className="sm:w-80 w-full bg-card border-r border-border flex flex-col min-h-screen">
      {/* Header */}
      <div className="p-4 border-b border-border">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center space-x-3">
            <Avatar className="w-10 h-10">
              <AvatarImage src={user?.Avatar || undefined} />
              <AvatarFallback data-testid="text-user-initials">
                {user?.DisplayName?.slice(0, 2)?.toUpperCase() || "U"}
              </AvatarFallback>
            </Avatar>
            <div>
              <h2 className="font-semibold text-foreground" data-testid="text-user-display-name">
                {user?.DisplayName}
              </h2>
              <p className="text-xs text-muted-foreground" data-testid="text-user-username">
                @{user?.Username}
              </p>
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <Button variant="ghost" size="sm" title="Settings" data-testid="button-settings">
              <Settings className="w-4 h-4" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              title="Log out"
              onClick={() => logoutMutation.mutate()}
              disabled={logoutMutation.isPending}
              data-testid="button-logout"
            >
              <LogOut className="w-4 h-4" />
            </Button>
          </div>
        </div>

        {/* Search */}
        <div className="relative">
          <Input
            placeholder="Search chats..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
            data-testid="input-search-chats"
          />
          <Search className="w-4 h-4 absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground" />
        </div>
      </div>

      {/* Chat List */}
      <div className="flex-1 overflow-y-auto">
        {filteredChats.length === 0 ? (
          <div className="p-4 text-center text-muted-foreground">
            <MessageCircle className="w-12 h-12 mx-auto mb-4 text-muted-foreground/50" />
            <p className="font-medium mb-2">No chats yet</p>
            <p className="text-sm">Start a new conversation to get chatting!</p>
          </div>
        ) : (
          <div className="p-2">
            {filteredChats.map((chat) => {
              const otherUser = getOtherUser(chat);
              const lastMessage = getLastMessage(chat);
              const isActive = activeChat?.id === chat.id;

              return (
                <div
                  key={chat.id}
                  className={`flex items-center space-x-3 p-3 rounded-lg cursor-pointer transition-colors ${
                    isActive
                      ? "bg-accent"
                      : "hover:bg-secondary"
                  }`}
                  onClick={() => setActiveChat(chat)}
                  data-testid={`chat-item-${chat.id}`}
                >
                  <Avatar className="w-12 h-12">
                    <AvatarImage src={otherUser.Avatar} />
                    <AvatarFallback>
                      {otherUser.DisplayName?.slice(0, 2)?.toUpperCase() || "U"}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <h3 className="font-semibold text-foreground truncate" data-testid={`text-chat-name-${chat.id}`}>
                        {otherUser.DisplayName}
                      </h3>
                      <div className="flex items-center gap-2">
                        {lastMessage && lastMessage.sentAt && (
                          <span className="text-xs text-muted-foreground" data-testid={`text-chat-time-${chat.id}`}>
                            {safeFormatDate(lastMessage.sentAt, "")}
                          </span>
                        )}
                        {(chat.unread_count ?? 0) > 0 && (
                          <span 
                            className="flex items-center justify-center min-w-[20px] h-5 px-1.5 bg-primary text-primary-foreground text-xs font-semibold rounded-full"
                            data-testid={`unread-badge-${chat.id}`}
                          >
                            {(chat.unread_count ?? 0) > 99 ? '99+' : chat.unread_count}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center justify-between">
                      <p className="text-sm text-muted-foreground truncate" data-testid={`text-chat-last-message-${chat.id}`}>
                        {lastMessage?.content || "No messages yet"}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Add New Chat Button */}
      <div className="p-4 border-t border-border mt-auto">
        <Button 
          className="w-full" 
          onClick={onOpenUserSearch}
          data-testid="button-new-chat"
        >
          <Plus className="w-4 h-4 mr-2" />
          Start New Chat
        </Button>
      </div>
    </div>
  );
}