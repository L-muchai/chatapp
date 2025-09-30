import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Check, CheckCheck } from "lucide-react";
import { format } from "date-fns";
import { safeFormatDate } from "@/utils/date";

// Define your own type instead of using @shared/schema
interface MessageWithSender {
  id: number;
  content: string;
  createdAt: string | Date;
  isRead?: boolean;
  sender: {
    id: number;
    displayName?: string;
    avatar?: string;
  };
}

interface MessageBubbleProps {
  message: MessageWithSender;
  isOwnMessage: boolean;
}

export function MessageBubble({ message, isOwnMessage }: MessageBubbleProps) {
  const formatTime = (dateString: string | Date) => {
    return format(new Date(dateString), "h:mm a");
  };

  if (isOwnMessage) {
    return (
      <div className="flex items-start justify-end" data-testid={`message-${message.id}`}>
        <div className="flex flex-col space-y-1 max-w-xs lg:max-w-md">
          <div className="bg-primary text-primary-foreground p-3 rounded-2xl rounded-tr-lg">
            <p className="text-sm" data-testid={`message-content-${message.id}`}>
              {message.content}
            </p>
          </div>
          <div className="flex items-center justify-end space-x-2 px-2">
            <span className="text-xs text-muted-foreground" data-testid={`message-time-${message.id}`}>
              {safeFormatDate(message.createdAt)}
            </span>
            {message.isRead ? (
              <CheckCheck className="w-3 h-3 text-blue-500" data-testid={`message-read-${message.id}`} />
            ) : (
              <Check className="w-3 h-3 text-muted-foreground" data-testid={`message-delivered-${message.id}`} />
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-start space-x-3" data-testid={`message-${message.id}`}>
      <Avatar className="w-8 h-8 flex-shrink-0">
        <AvatarImage src={message.sender.avatar || undefined} />
        <AvatarFallback>
          {message.sender.displayName?.slice(0, 2)?.toUpperCase() || "U"}
        </AvatarFallback>
      </Avatar>
      <div className="flex flex-col space-y-1 max-w-xs lg:max-w-md">
        <div className="bg-card border border-border p-3 rounded-2xl rounded-tl-lg">
          <p className="text-sm text-foreground" data-testid={`message-content-${message.id}`}>
            {message.content}
          </p>
        </div>
        <div className="flex items-center space-x-2 px-2">
          <span className="text-xs text-muted-foreground" data-testid={`message-time-${message.id}`}>
            {formatTime(message.createdAt)}
          </span>
        </div>
      </div>
    </div>
  );
}
