import { createContext, ReactNode, useContext, useState, useEffect, useCallback } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "../lib/queryClient";
import { useAuth } from "./use-auth";
import type { ChatWithUsers, MessageWithSender } from "@shared/schema";

type ChatContextType = {
  chats: ChatWithUsers[];
  activeChat: ChatWithUsers | null;
  messages: MessageWithSender[];
  isConnected: boolean;
  isTyping: Record<string, boolean>;
  setActiveChat: (chat: ChatWithUsers | null) => void;
  sendMessage: (content: string) => void;
  startTyping: () => void;
  stopTyping: () => void;
  markMessagesAsRead: (chatId: string) => void;
  searchUsers: (query: string) => Promise<any[]>;
  createChat: (userId: string) => Promise<void>;
};

export const ChatContext = createContext<ChatContextType | null>(null);

export function ChatProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [ws, setWs] = useState<WebSocket | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [activeChat, setActiveChat] = useState<ChatWithUsers | null>(null);
  const [isTyping, setIsTyping] = useState<Record<string, boolean>>({});

  // Fetch user chats
  const { data: chats = [] } = useQuery<ChatWithUsers[]>({
    queryKey: ["/api/chats"],
    enabled: !!user?.isProfileSetup,
  });

  // Fetch messages for active chat
  const { data: messages = [] } = useQuery<MessageWithSender[]>({
    queryKey: ["/api/chats", activeChat?.id, "messages"],
    enabled: !!activeChat,
  });

  // WebSocket connection
  useEffect(() => {
    if (!user?.isProfileSetup) return;

    const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    const wsUrl = `${protocol}//${window.location.host}/ws`;
    const socket = new WebSocket(wsUrl);

    socket.onopen = () => {
      setIsConnected(true);
      socket.send(JSON.stringify({
        type: 'authenticate',
        userId: user.id,
      }));
    };

    socket.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        
        switch (data.type) {
          case 'new_message':
            // Invalidate queries to refetch data
            queryClient.invalidateQueries({ queryKey: ["/api/chats"] });
            if (activeChat) {
              queryClient.invalidateQueries({ 
                queryKey: ["/api/chats", activeChat.id, "messages"] 
              });
            }
            break;
            
          case 'typing':
            setIsTyping(prev => ({
              ...prev,
              [data.chatId]: data.isTyping,
            }));
            break;
            
          case 'message_read':
            // Update message read status
            queryClient.invalidateQueries({ queryKey: ["/api/chats"] });
            break;
        }
      } catch (error) {
        console.error('WebSocket message error:', error);
      }
    };

    socket.onclose = () => {
      setIsConnected(false);
    };

    setWs(socket);

    return () => {
      socket.close();
    };
  }, [user?.isProfileSetup, user?.id, queryClient, activeChat]);

  const sendMessage = useCallback((content: string) => {
    if (ws && activeChat && isConnected) {
      ws.send(JSON.stringify({
        type: 'send_message',
        chatId: activeChat.id,
        content,
      }));
    }
  }, [ws, activeChat, isConnected]);

  const startTyping = useCallback(() => {
    if (ws && activeChat && isConnected) {
      ws.send(JSON.stringify({
        type: 'typing',
        chatId: activeChat.id,
        isTyping: true,
      }));
    }
  }, [ws, activeChat, isConnected]);

  const stopTyping = useCallback(() => {
    if (ws && activeChat && isConnected) {
      ws.send(JSON.stringify({
        type: 'typing',
        chatId: activeChat.id,
        isTyping: false,
      }));
    }
  }, [ws, activeChat, isConnected]);

  const markMessagesAsRead = useCallback(async (chatId: string) => {
    try {
      await apiRequest("POST", `/api/chats/${chatId}/read`);
      queryClient.invalidateQueries({ queryKey: ["/api/chats"] });
    } catch (error) {
      console.error('Failed to mark messages as read:', error);
    }
  }, [queryClient]);

  const searchUsers = useCallback(async (query: string) => {
    if (!query.trim()) return [];
    
    try {
      const res = await apiRequest("GET", `/api/users/search?q=${encodeURIComponent(query)}`);
      return await res.json();
    } catch (error) {
      console.error('User search failed:', error);
      return [];
    }
  }, []);

  const createChat = useCallback(async (userId: string) => {
    try {
      const res = await apiRequest("POST", "/api/chats", { user2Id: userId });
      const chat = await res.json();
      setActiveChat(chat);
      queryClient.invalidateQueries({ queryKey: ["/api/chats"] });
    } catch (error) {
      console.error('Failed to create chat:', error);
    }
  }, [queryClient]);

  return (
    <ChatContext.Provider
      value={{
        chats,
        activeChat,
        messages,
        isConnected,
        isTyping,
        setActiveChat,
        sendMessage,
        startTyping,
        stopTyping,
        markMessagesAsRead,
        searchUsers,
        createChat,
      }}
    >
      {children}
    </ChatContext.Provider>
  );
}

export function useChat() {
  const context = useContext(ChatContext);
  if (!context) {
    throw new Error("useChat must be used within a ChatProvider");
  }
  return context;
}
