import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/use-auth";
import { useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { UserPlus, Camera } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface ProfileSetupData {
  username: string;
  displayName: string;
  bio?: string;
  avatar?: string;
}

export default function ProfileSetupPage() {
  const navigate = useNavigate();
  const { user, isLoading } = useAuth(); // Make sure to get isLoading
  const { toast } = useToast();

  const form = useForm<ProfileSetupData>({
    defaultValues: {
      username: user?.Username || "",
      displayName: "",
      bio: "",
      avatar: "",
    },
  });

  useEffect(() => {
    // Don't redirect while still loading user data
    if (isLoading) return;

    if (!user) {
      console.log("No user found, redirecting to /auth");
      navigate("/auth");
    } else if (!user.Verified) {
      console.log("User not verified, redirecting to /verify-email");
      navigate("/verify-email");
    } else {
      console.log("User is verified, staying on profile setup page");
    }
  }, [user, isLoading, navigate]);

  // Update form when user data becomes available
  useEffect(() => {
    if (user && user.Username) {
      form.setValue("username", user.Username);
      console.log("Set username in form to:", user.Username);
    }
  }, [user, form]);

  const profileSetupMutation = useMutation({
    mutationFn: async (data: ProfileSetupData) => {
      // Now we can send the data as-is since backend uses JWT
      const res = await apiRequest("POST", "/auth/profile-setup", data);
      return await res.json();
    },
    onSuccess: (response) => {
      // Backend returns { message, user }
      queryClient.setQueryData(["user"], response.user);
      toast({
        title: "Profile setup complete!",
        description: "Welcome to ChatApp. You can now start chatting.",
      });
      navigate("/");
    },
    onError: async (error: any) => {
      let message = "Something went wrong. Please try again.";

      try {
        const data = JSON.parse(error.message); // if apiRequest throws a Response.json() string
        if (data.error) message = data.error;
      } catch {
        if (error.message.includes("username already exists")) {
          message = "That username is already taken. Please choose another.";
        }
      }

      toast({
        title: "Profile setup failed",
        description: message,
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: ProfileSetupData) => {
    profileSetupMutation.mutate(data);
  };

  // Show loading while fetching user data
  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-blue-50 to-indigo-100">
        <div className="text-center">
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  // Redirect guard - only render after we've checked user state
  if (!user || !user.Verified) return null;

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-blue-50 to-indigo-100">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-primary rounded-2xl mb-4">
            <UserPlus className="w-8 h-8 text-primary-foreground" />
          </div>
          <h1 className="text-3xl font-bold text-foreground">Set Up Profile</h1>
          <p className="text-muted-foreground mt-2">
            Choose your username and display name
          </p>
        </div>

        <Card className="border border-border shadow-lg">
          <CardContent className="pt-6">
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              {/* Avatar Selection */}
              <div className="text-center">
                <div className="inline-block relative">
                  <div className="w-24 h-24 rounded-full bg-secondary flex items-center justify-center border-4 border-border">
                    <UserPlus className="w-12 h-12 text-muted-foreground" />
                  </div>
                  <button
                    type="button"
                    className="absolute bottom-0 right-0 bg-primary text-primary-foreground rounded-full p-2 shadow-lg hover:bg-primary/90 transition-colors"
                    data-testid="button-upload-avatar"
                  >
                    <Camera className="w-4 h-4" />
                  </button>
                </div>
                <p className="text-xs text-muted-foreground mt-2">
                  Avatar upload coming soon
                </p>
              </div>

              <div>
                <Label htmlFor="username">Username *</Label>
                <Input
                  id="username"
                  placeholder="@username"
                  {...form.register("username", { required: "Username is required" })}
                  data-testid="input-username"
                />
                {form.formState.errors.username && (
                  <p className="text-sm text-destructive mt-1">
                    {form.formState.errors.username.message}
                  </p>
                )}
              </div>

              <div>
                <Label htmlFor="displayName">Display Name *</Label>
                <Input
                  id="displayName"
                  placeholder="Your display name"
                  {...form.register("displayName", { required: "Display name is required" })}
                  data-testid="input-display-name"
                />
                {form.formState.errors.displayName && (
                  <p className="text-sm text-destructive mt-1">
                    {form.formState.errors.displayName.message}
                  </p>
                )}
              </div>

              <div>
                <Label htmlFor="bio">Bio (Optional)</Label>
                <Textarea
                  id="bio"
                  placeholder="Tell others about yourself..."
                  rows={3}
                  {...form.register("bio")}
                  data-testid="input-bio"
                />
              </div>

              <Button
                type="submit"
                className="w-full"
                disabled={profileSetupMutation.isPending}
                data-testid="button-complete-setup"
              >
                {profileSetupMutation.isPending ? "Setting up..." : "Complete Setup"}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}