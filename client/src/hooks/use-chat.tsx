import { createContext, ReactNode, useContext, useState, useEffect, useCallback } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "../lib/queryClient";
import { useAuth } from "./use-auth";
import { User } from "./use-auth"

const API_URL = import.meta.env.VITE_API_URL;

// --- Local Types ---
export type Chat = {
  id: string;
  participants: User[];
  lastMessage?: string;
  updatedAt: string;
};

export type Message = {
  id: string;
  chatId: string;
  senderId: string;
  content: string;
  createdAt: string;
  read: boolean;
};

// --- Context Type ---
type ChatContextType = {
  chats: Chat[];
  activeChat: Chat | null;
  messages: Message[];
  isConnected: boolean;
  isTyping: Record<string, boolean>;
  setActiveChat: (chat: Chat | null) => void;
  sendMessage: (content: string) => void;
  startTyping: () => void;
  stopTyping: () => void;
  markMessagesAsRead: (chatId: string) => void;
  searchUsers: (query: string) => Promise<User[]>;
  createChat: (userId: string) => Promise<void>;
};

export const ChatContext = createContext<ChatContextType | null>(null);

// --- Provider ---
export function ChatProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [ws, setWs] = useState<WebSocket | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [activeChat, setActiveChat] = useState<Chat | null>(null);
  const [isTyping, setIsTyping] = useState<Record<string, boolean>>({});

  // Fetch user chats
  const { data: chats = [] } = useQuery<Chat[]>({
    queryKey: ["/api/chats"],
    enabled: !!user?.IsProfileSetup,
  });

  // Fetch messages for active chat
  const { data: messages = [] } = useQuery<Message[]>({
    queryKey: ["/api/chats", activeChat?.id, "messages"],
    enabled: !!activeChat,
  });

  // WebSocket connection
  useEffect(() => {
    if (!user?.IsProfileSetup) return;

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
            queryClient.invalidateQueries({ queryKey: ["/api/chats"] });
            if (activeChat) {
              queryClient.invalidateQueries({ queryKey: ["/api/chats", activeChat.id, "messages"] });
            }
            break;

          case 'typing':
            setIsTyping(prev => ({
              ...prev,
              [data.chatId]: data.isTyping,
            }));
            break;

          case 'message_read':
            queryClient.invalidateQueries({ queryKey: ["/api/chats"] });
            break;
        }
      } catch (error) {
        console.error('WebSocket message error:', error);
      }
    };

    socket.onclose = () => setIsConnected(false);

    setWs(socket);

    return () => socket.close();
  }, [user?.IsProfileSetup, user?.id, queryClient, activeChat]);

  // --- Actions ---
  const sendMessage = useCallback((content: string) => {
    if (ws && activeChat && isConnected) {
      ws.send(JSON.stringify({ type: 'send_message', chatId: activeChat.id, content }));
    }
  }, [ws, activeChat, isConnected]);

  const startTyping = useCallback(() => {
    if (ws && activeChat && isConnected) {
      ws.send(JSON.stringify({ type: 'typing', chatId: activeChat.id, isTyping: true }));
    }
  }, [ws, activeChat, isConnected]);

  const stopTyping = useCallback(() => {
    if (ws && activeChat && isConnected) {
      ws.send(JSON.stringify({ type: 'typing', chatId: activeChat.id, isTyping: false }));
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
      const res = await apiRequest(
        "GET", 
        `${API_URL}/chat/search?q=${encodeURIComponent(query)}`
      );
      return await res.json() as User[];
    } catch (error) {
      console.error('User search failed:', error);
      return [];
    }
  }, []);

  const createChat = useCallback(async (userId: string) => {
    try {
      const res = await apiRequest("POST", "/api/chats", { user2Id: userId });
      const chat = await res.json() as Chat;
      setActiveChat(chat);
      queryClient.invalidateQueries({ queryKey: ["/api/chats"] });
    } catch (error) {
      console.error('Failed to create chat:', error);
    }
  }, [queryClient]);

  return (
    <ChatContext.Provider value={{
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
    }}>
      {children}
    </ChatContext.Provider>
  );
}

// --- Hook ---
export function useChat() {
  const context = useContext(ChatContext);
  if (!context) throw new Error("useChat must be used within a ChatProvider");
  return context;
}
