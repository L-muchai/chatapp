import { createContext, ReactNode, useContext, useState, useEffect, useCallback } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "../lib/queryClient";
import { useAuth } from "./use-auth";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:8080";

// --- Backend User Type (matches Go struct with capitalized fields) ---
export type BackendUser = {
  ID: number;
  Email: string;
  Username?: string;
  DisplayName?: string;
  Verified?: boolean;
  IsProfileSetup?: boolean;
  Bio?: string;
  Avatar?: string;
  CreatedAt?: string;
  UpdatedAt?: string;
};

// --- Local Types ---
export type Chat = {
  id: number;
  User1ID: number;
  User2ID: number;
  user1: BackendUser;
  user2: BackendUser;
  lastMessage?: string;
  UpdatedAt: string;
  messages?: Message[];
  unread_count?: number;
};

export type Message = {
  id: number;
  chatId: number;
  senderId: number;
  content: string;
  sentAt: string;
  deliveredAt: string;
  read: boolean;
};

export type MessageWithSender = Message & {
  sender: {
    id: number;
    displayName?: string;
    avatar?: string;
  };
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
  markMessagesAsRead: (chatId: number) => void;
  searchUsers: (query: string) => Promise<BackendUser[]>;
  createChat: (userId: number) => Promise<void>;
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
    queryKey: ["chat", "conversations"],
    enabled: !!user?.IsProfileSetup,
  });

  // Fetch messages for active chat - FIX: Use correct query format
  const { data: messages = [] } = useQuery<Message[]>({
    queryKey: ["chat", "conversations", activeChat?.id, "messages"],
    queryFn: async () => {
      if (!activeChat) return [];
      const res = await apiRequest("GET", `/chat/conversations/${activeChat.id}/messages`);
      const data = await res.json();
      
      // Transform backend response to match frontend Message type
      return data.map((msg: any) => ({
        id: msg.ID || msg.id,
        chatId: msg.ConversationID || msg.conversationId || msg.conversation_id,
        senderId: msg.SenderID || msg.senderId || msg.sender_id,
        content: msg.Content || msg.content,
        sentAt: msg.SentAt || msg.sentAt || msg.sent_at,
        deliveredAt: msg.DeliveredAt || msg.deliveredAt || msg.delivered_at,
        read: msg.Read ?? msg.read ?? false,
      }));
    },
    enabled: !!activeChat,
  });

  // Debug effect to log messages
  useEffect(() => {
    console.log('Active chat changed:', activeChat?.id);
    console.log('Messages loaded:', messages?.length);
    if (messages?.length > 0) {
      console.log('First message:', messages[0]);
    }
  }, [activeChat, messages]);

  // WebSocket connection
  useEffect(() => {
    if (!user?.IsProfileSetup) return;

    const token = localStorage.getItem("token");
    const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    const wsUrl = `${protocol}//${API_URL.replace(/^https?:\/\//, '')}/ws?token=${encodeURIComponent(token || '')}`;
    
    console.log('Connecting to WebSocket:', wsUrl);
    const socket = new WebSocket(wsUrl);

    socket.onopen = () => {
      console.log('WebSocket connected');
      setIsConnected(true);
      socket.send(JSON.stringify({
        type: 'authenticate',
        userId: user.ID,
      }));
    };

    socket.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        console.log('WebSocket message received:', data);

        switch (data.type) {
          case 'new_message':
            console.log('New message received:', {
              conversationId: data.conversationId,
              activeChat: activeChat?.id,
              shouldUpdate: data.conversationId === activeChat?.id
            });
            
            // Always invalidate conversations list to update last message
            queryClient.invalidateQueries({ queryKey: ["chat", "conversations"] });
            
            // If this message is for the active chat, invalidate its messages
            if (data.conversationId) {
              queryClient.invalidateQueries({ 
                queryKey: ["chat", "conversations", data.conversationId, "messages"] 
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
            queryClient.invalidateQueries({ queryKey: ["chat", "conversations"] });
            if (activeChat) {
              queryClient.invalidateQueries({ 
                queryKey: ["chat", "conversations", activeChat.id, "messages"] 
              });
            }
            break;

          default:
            console.log('Unknown message type:', data.type);
        }
      } catch (error) {
        console.error('WebSocket message error:', error);
      }
    };

    socket.onerror = (error) => {
      console.error('WebSocket error:', error);
    };

    socket.onclose = () => {
      console.log('WebSocket disconnected');
      setIsConnected(false);
    };

    setWs(socket);

    return () => {
      console.log('Closing WebSocket connection');
      socket.close();
    };
  }, [user?.IsProfileSetup, user?.ID, queryClient, activeChat?.id]);

  // --- Actions ---
  const sendMessage = useCallback((content: string) => {
    if (!ws || !activeChat || !isConnected || !user) {
      console.error('Cannot send message:', { 
        hasWs: !!ws, 
        hasActiveChat: !!activeChat, 
        isConnected, 
        hasUser: !!user 
      });
      return;
    }

    const currentUserId = user.ID;
    const user1Id = activeChat.user1.ID;
    const user2Id = activeChat.user2.ID;
    
    // Determine the receiver (the other user in the chat)
    const receiverId = user1Id === currentUserId ? user2Id : user1Id;
    
    console.log('Sending message:', {
      receiverId,
      user1Id,
      user2Id,
      currentUserId,
      content
    });
    
    // Validate receiver_id
    if (!receiverId || receiverId === 0) {
      console.error('Invalid receiver ID:', {
        receiverId,
        user1Id,
        user2Id,
        currentUserId,
        activeChat
      });
      return;
    }
    
    ws.send(JSON.stringify({ 
      type: 'message',
      receiver_id: receiverId, 
      content 
    }));
  }, [ws, activeChat, isConnected, user]);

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

  const markMessagesAsRead = useCallback(async (chatId: number) => {
    try {
      console.log('Marking messages as read for chat:', chatId);
      await apiRequest("POST", `/chat/conversations/${chatId}/read`);
      queryClient.invalidateQueries({ queryKey: ["chat", "conversations"] });
      queryClient.invalidateQueries({ 
        queryKey: ["chat", "conversations", chatId, "messages"] 
      });
    } catch (error) {
      console.error('Failed to mark messages as read:', error);
    }
  }, [queryClient]);

  const searchUsers = useCallback(async (query: string) => {
    if (!query.trim()) return [];
    try {
      const res = await apiRequest("GET", `/chat/search?q=${encodeURIComponent(query)}`);
      return await res.json() as BackendUser[];
    } catch (error) {
      console.error('User search failed:', error);
      return [];
    }
  }, []);

  const createChat = useCallback(async (userId: number) => {
    try {
      if (isNaN(userId) || userId <= 0) {
        console.error('Invalid user ID:', userId);
        throw new Error('Invalid user ID');
      }

      console.log('Creating chat with user ID:', userId);
      
      const res = await apiRequest("POST", "/chat/chats", { user2Id: userId });
      const chat = await res.json() as Chat;
      console.log('Chat created:', chat);
      setActiveChat(chat);
      queryClient.invalidateQueries({ queryKey: ["chat", "conversations"] });
    } catch (error) {
      console.error('Failed to create chat:', error);
      throw error;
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