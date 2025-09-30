import { useState, useEffect } from "react";
import { useChat } from "@/hooks/use-chat";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Search, X } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface UserSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface SearchResult {
  id: number; // ✅ Changed from string to number
  username: string;
  displayName: string;
  avatar?: string;
  bio?: string;
}

export function UserSearchModal({ isOpen, onClose }: UserSearchModalProps) {
  const { searchUsers, createChat } = useChat();
  const { toast } = useToast();
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);

  useEffect(() => {
    const timeoutId = setTimeout(async () => {
      if (searchQuery.trim()) {
        setIsSearching(true);
        try {
          const results = await searchUsers(searchQuery.trim());
          setSearchResults(
            results.map((user: any) => ({
              id: user.id, // Now preserves the numeric type
              username: user.username,
              displayName: user.displayName,
              avatar: user.avatar,
              bio: user.bio,
            }))
          );
        } catch (error) {
          console.error("Search failed:", error);
          setSearchResults([]);
        } finally {
          setIsSearching(false);
        }
      } else {
        setSearchResults([]);
      }
    }, 300);

    return () => clearTimeout(timeoutId);
  }, [searchQuery, searchUsers]);

  const handleStartChat = async (userId: number) => { // ✅ Changed parameter type
    try {
      await createChat(userId);
      toast({
        title: "Chat started",
        description: "You can now send messages to this user.",
      });
      onClose();
      setSearchQuery("");
      setSearchResults([]);
    } catch (error) {
      toast({
        title: "Failed to start chat",
        description: "Please try again.",
        variant: "destructive",
      });
    }
  };

  const handleClose = () => {
    onClose();
    setSearchQuery("");
    setSearchResults([]);
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center justify-between">
            Find Users
            <Button variant="ghost" size="sm" onClick={handleClose} data-testid="button-close-modal">
              <X className="w-4 h-4" />
            </Button>
          </DialogTitle>
        </DialogHeader>
        
        <div className="space-y-4">
          {/* Search Input */}
          <div className="relative">
            <Input
              placeholder="Search by username..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
              data-testid="input-user-search"
            />
            <Search className="w-4 h-4 absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground" />
          </div>

          {/* Search Results */}
          <div className="max-h-80 overflow-y-auto space-y-2">
            {isSearching ? (
              <div className="text-center py-8 text-muted-foreground">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-2"></div>
                <p>Searching...</p>
              </div>
            ) : searchQuery.trim() && searchResults.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <Search className="w-12 h-12 mx-auto mb-2 text-muted-foreground/50" />
                <p className="font-medium mb-1">No users found</p>
                <p className="text-sm">Try searching with a different username</p>
              </div>
            ) : searchResults.length > 0 ? (
              searchResults.map((user) => (
                <div
                  key={user.id}
                  className="flex items-center justify-between p-3 hover:bg-secondary rounded-lg"
                  data-testid={`user-result-${user.id}`}
                >
                  <div className="flex items-center space-x-3">
                    <Avatar className="w-10 h-10">
                      <AvatarImage src={user.avatar} />
                      <AvatarFallback>
                        {user.displayName?.slice(0, 2)?.toUpperCase() || "U"}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <h4 className="font-medium text-foreground" data-testid={`text-user-display-name-${user.id}`}>
                        {user.displayName}
                      </h4>
                      <p className="text-sm text-muted-foreground" data-testid={`text-user-username-${user.id}`}>
                        @{user.username}
                      </p>
                      {user.bio && (
                        <p className="text-xs text-muted-foreground mt-1" data-testid={`text-user-bio-${user.id}`}>
                          {user.bio}
                        </p>
                      )}
                    </div>
                  </div>
                  <Button
                    size="sm"
                    onClick={() => handleStartChat(user.id)}
                    data-testid={`button-start-chat-${user.id}`}
                  >
                    Chat
                  </Button>
                </div>
              ))
            ) : (
              !searchQuery.trim() && (
                <div className="text-center py-8 text-muted-foreground">
                  <Search className="w-12 h-12 mx-auto mb-2 text-muted-foreground/50" />
                  <p>Start typing to search for users</p>
                </div>
              )
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}