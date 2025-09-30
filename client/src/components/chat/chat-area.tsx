import { useChat } from "@/hooks/use-chat";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { MessageBubble } from "./message-bubble";
import { Phone, Video, MoreVertical, Paperclip, Send, MessageCircle } from "lucide-react";
import { useState, useEffect, useRef, KeyboardEvent } from "react";
import { format, isToday, isYesterday } from "date-fns";

export function ChatArea() {
  const { user } = useAuth();
  const { activeChat, messages, sendMessage, startTyping, stopTyping, isTyping, markMessagesAsRead } = useChat();
  const [messageInput, setMessageInput] = useState("");
  const [isUserTyping, setIsUserTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const typingTimeoutRef = useRef<NodeJS.Timeout>();

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    if (activeChat) {
      markMessagesAsRead(activeChat.id);
    }
  }, [activeChat, markMessagesAsRead]);

  const handleSendMessage = () => {
    if (messageInput.trim() && activeChat) {
      sendMessage(messageInput.trim());
      setMessageInput("");
      stopTyping();
      setIsUserTyping(false);
    }
  };

  const handleInputChange = (value: string) => {
    setMessageInput(value);
    
    if (!isUserTyping && value.trim()) {
      setIsUserTyping(true);
      startTyping();
    }

    // Clear existing timeout
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    // Set new timeout to stop typing
    typingTimeoutRef.current = setTimeout(() => {
      setIsUserTyping(false);
      stopTyping();
    }, 1000);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const getOtherUser = () => {
    if (!activeChat || !user) return null;
    return activeChat.user1.ID === user.ID ? activeChat.user2 : activeChat.user1;
  };

  const formatDateDivider = (dateString?: string) => {
    if (!dateString) return "Unknown date";
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return "Invalid date";

    if (isToday(date)) return "Today";
    if (isYesterday(date)) return "Yesterday";
    return format(date, "MMMM d, yyyy");
  };

  const groupMessagesByDate = () => {
    const groups: { [key: string]: typeof messages } = {};
    
    messages.forEach(message => {
      // Validate the date before formatting
      if (!message.createdAt) return;
      
      const dateObj = new Date(message.createdAt);
      if (isNaN(dateObj.getTime())) return; // Skip invalid dates
      
      const date = format(dateObj, "yyyy-MM-dd");
      if (!groups[date]) {
        groups[date] = [];
      }
      groups[date].push(message);
    });

    return groups;
  };

  if (!activeChat) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center bg-background">
        <MessageCircle className="w-24 h-24 text-muted-foreground/50 mb-4" />
        <h2 className="text-2xl font-semibold text-foreground mb-2">Welcome to ChatApp</h2>
        <p className="text-muted-foreground text-center max-w-md">
          Select a chat from the sidebar or start a new conversation to begin messaging.
        </p>
      </div>
    );
  }

  const otherUser = getOtherUser();
  const messageGroups = groupMessagesByDate();

  return (
    <div className="flex-1 flex flex-col">
      {/* Chat Header */}
      <div className="p-4 bg-card border-b border-border">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <Avatar className="w-10 h-10">
              <AvatarImage src={otherUser?.Avatar || undefined} />
              <AvatarFallback>
                {otherUser?.DisplayName?.slice(0, 2)?.toUpperCase() || "U"}
              </AvatarFallback>
            </Avatar>
            <div>
              <h2 className="font-semibold text-foreground" data-testid="text-chat-user-name">
                {otherUser?.DisplayName}
              </h2>
              <p className="text-sm text-green-500 flex items-center">
                <span className="w-2 h-2 bg-green-500 rounded-full mr-2"></span>
                Online
              </p>
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <Button variant="ghost" size="sm" title="Voice call" data-testid="button-voice-call">
              <Phone className="w-4 h-4" />
            </Button>
            <Button variant="ghost" size="sm" title="Video call" data-testid="button-video-call">
              <Video className="w-4 h-4" />
            </Button>
            <Button variant="ghost" size="sm" title="More options" data-testid="button-more-options">
              <MoreVertical className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </div>

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4" data-testid="messages-container">
        {Object.entries(messageGroups).map(([date, dateMessages]) => (
          <div key={date}>
            {/* Date Divider */}
            <div className="flex items-center justify-center mb-4">
              <span className="text-xs text-muted-foreground bg-secondary px-3 py-1 rounded-full">
                {formatDateDivider(dateMessages[0].createdAt)}
              </span>
            </div>

            {/* Messages for this date */}
            {dateMessages.map((message) => {
              const sender =
                message.senderId === user?.ID
                  ? { id: user?.ID, DisplayName: user?.DisplayName || "You", avatar: user?.Avatar }
                  : { id: message.senderId, displayName: otherUser?.DisplayName, avatar: otherUser?.Avatar };

              const messageWithSender = { ...message, sender };

              return (
                <MessageBubble
                  key={message.id}
                  message={messageWithSender}
                  isOwnMessage={message.senderId === user?.ID}
                />
              );
            })}
          </div>
        ))}

        {/* Typing Indicator */}
        {isTyping[activeChat.id] && (
          <div className="flex items-start space-x-3">
            <Avatar className="w-8 h-8">
              <AvatarImage src={otherUser?.Avatar || undefined} />
              <AvatarFallback>
                {otherUser?.DisplayName?.slice(0, 2)?.toUpperCase() || "U"}
              </AvatarFallback>
            </Avatar>
            <div className="bg-card border border-border p-3 rounded-2xl rounded-tl-lg">
              <div className="flex space-x-1">
                <div className="w-2 h-2 bg-muted-foreground rounded-full animate-pulse"></div>
                <div className="w-2 h-2 bg-muted-foreground rounded-full animate-pulse" style={{ animationDelay: '0.3s' }}></div>
                <div className="w-2 h-2 bg-muted-foreground rounded-full animate-pulse" style={{ animationDelay: '0.6s' }}></div>
              </div>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Message Input */}
      <div className="p-4 bg-card border-t border-border">
        <div className="flex items-end space-x-3">
          <Button variant="ghost" size="sm" title="Attach file" data-testid="button-attach">
            <Paperclip className="w-4 h-4" />
          </Button>
          
          <div className="flex-1 min-h-12 max-h-32 bg-secondary rounded-2xl flex items-end">
            <Textarea
              placeholder="Type a message..."
              value={messageInput}
              onChange={(e) => handleInputChange(e.target.value)}
              onKeyDown={handleKeyDown}
              className="flex-1 bg-transparent border-0 resize-none focus-visible:ring-0 focus-visible:ring-offset-0"
              rows={1}
              data-testid="input-message"
            />
          </div>
          
          <Button 
            size="sm" 
            title="Send message" 
            onClick={handleSendMessage}
            disabled={!messageInput.trim()}
            data-testid="button-send"
          >
            <Send className="w-4 h-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}
