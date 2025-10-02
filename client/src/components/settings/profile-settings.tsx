import { useAuth } from "@/hooks/use-auth";
import { useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { useEffect } from "react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Camera } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface ProfileUpdateData {
  username: string;
  displayName: string;
  bio: string;
}

export function ProfileSettings() {
  const { user } = useAuth();
  const { toast } = useToast();

  const form = useForm<ProfileUpdateData>({
    defaultValues: {
      username: user?.Username || "",
      displayName: user?.DisplayName || "",
      bio: user?.Bio || "",
    },
  });

  // Update default values if user changes
  useEffect(() => {
    if (user) {
      form.reset({
        username: user.Username || "",
        displayName: user.DisplayName || "",
        bio: user.Bio || "",
      });
    }
  }, [user, form]);

  const updateProfileMutation = useMutation({
    mutationFn: async (data: ProfileUpdateData) => {
      const res = await apiRequest("PUT", "/auth/profile", data);
      return await res.json();
    },
    onSuccess: (response) => {
      queryClient.setQueryData(["user"], response.user);
      toast({
        title: "Profile updated",
        description: "Your profile has been updated successfully.",
      });
    },
    onError: (error: any) => {
      let message = "Failed to update profile. Please try again.";
      try {
        const data = JSON.parse(error.message);
        if (data.error) message = data.error;
      } catch {
        if (error.message.includes("username already exists")) {
          message = "That username is already taken.";
        }
      }
      toast({
        title: "Update failed",
        description: message,
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: ProfileUpdateData) => {
    updateProfileMutation.mutate(data);
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Profile Settings</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          {/* Avatar Section */}
          <div className="flex items-center gap-4">
            <div className="relative">
              <Avatar className="w-20 h-20">
                <AvatarImage src={user?.Avatar || undefined} />
                <AvatarFallback>
                  {user?.DisplayName?.slice(0, 2)?.toUpperCase() || "U"}
                </AvatarFallback>
              </Avatar>
              <button
                type="button"
                className="absolute bottom-0 right-0 bg-primary text-primary-foreground rounded-full p-2 shadow-lg hover:bg-primary/90 transition-colors"
                data-testid="button-upload-avatar"
              >
                <Camera className="w-3 h-3" />
              </button>
            </div>
            <div>
              <p className="text-sm font-medium">Profile Picture</p>
              <p className="text-xs text-muted-foreground">
                Avatar upload coming soon
              </p>
            </div>
          </div>

          {/* Username */}
          <div>
            <Label htmlFor="username">Username</Label>
            <Input
              id="username"
              placeholder="@username"
              {...form.register("username", { 
                required: "Username is required",
                pattern: {
                  value: /^[a-zA-Z0-9_]+$/,
                  message: "Username can only contain letters, numbers, and underscores"
                }
              })}
              data-testid="input-username"
            />
            {form.formState.errors.username && (
              <p className="text-sm text-destructive mt-1">
                {form.formState.errors.username.message}
              </p>
            )}
          </div>

          {/* Display Name */}
          <div>
            <Label htmlFor="displayName">Display Name</Label>
            <Input
              id="displayName"
              placeholder="Your display name"
              {...form.register("displayName", { 
                required: "Display name is required" 
              })}
              data-testid="input-display-name"
            />
            {form.formState.errors.displayName && (
              <p className="text-sm text-destructive mt-1">
                {form.formState.errors.displayName.message}
              </p>
            )}
          </div>

          {/* Bio */}
          <div>
            <Label htmlFor="bio">Bio</Label>
            <Textarea
              id="bio"
              placeholder="Tell others about yourself..."
              rows={4}
              {...form.register("bio")}
              data-testid="input-bio"
            />
            <p className="text-xs text-muted-foreground mt-1">
              {form.watch("bio")?.length || 0} / 500 characters
            </p>
          </div>

          {/* Save Button */}
          <div className="flex justify-end gap-3">
            <Button
              type="button"
              variant="outline"
              onClick={() => form.reset()}
              disabled={updateProfileMutation.isPending}
            >
              Reset
            </Button>
            <Button
              type="submit"
              disabled={updateProfileMutation.isPending || !form.formState.isDirty}
              data-testid="button-save-profile"
            >
              {updateProfileMutation.isPending ? "Saving..." : "Save Changes"}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
