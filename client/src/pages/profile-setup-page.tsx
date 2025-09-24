import { useEffect } from "react";
import { useLocation } from "wouter";
import { useAuth } from "@/hooks/use-auth";
import { useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { profileSetupSchema } from "@shared/schema";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { UserPlus, Camera } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { z } from "zod";

type ProfileSetupData = z.infer<typeof profileSetupSchema>;

export default function ProfileSetupPage() {
  const [, setLocation] = useLocation();
  const { user } = useAuth();
  const { toast } = useToast();

  useEffect(() => {
    if (!user) {
      setLocation("/auth");
    } else if (!user.isEmailVerified) {
      setLocation("/verify-email");
    } else if (user.isProfileSetup) {
      setLocation("/");
    }
  }, [user, setLocation]);

  const form = useForm<ProfileSetupData>({
    resolver: zodResolver(profileSetupSchema),
    defaultValues: {
      username: "",
      displayName: "",
      bio: "",
      avatar: "",
    },
  });

  const profileSetupMutation = useMutation({
    mutationFn: async (data: ProfileSetupData) => {
      const res = await apiRequest("POST", "/api/profile-setup", data);
      return await res.json();
    },
    onSuccess: (updatedUser) => {
      queryClient.setQueryData(["/api/user"], updatedUser);
      toast({
        title: "Profile setup complete!",
        description: "Welcome to ChatApp. You can now start chatting.",
      });
      setLocation("/");
    },
    onError: (error: Error) => {
      toast({
        title: "Profile setup failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: ProfileSetupData) => {
    profileSetupMutation.mutate(data);
  };

  if (!user || !user.isEmailVerified || user.isProfileSetup) return null;

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-blue-50 to-indigo-100">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-primary rounded-2xl mb-4">
            <UserPlus className="w-8 h-8 text-primary-foreground" />
          </div>
          <h1 className="text-3xl font-bold text-foreground">Set Up Profile</h1>
          <p className="text-muted-foreground mt-2">Choose your username and display name</p>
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
                <p className="text-xs text-muted-foreground mt-2">Avatar upload coming soon</p>
              </div>

              <div>
                <Label htmlFor="username">Username *</Label>
                <Input
                  id="username"
                  placeholder="@username"
                  {...form.register("username")}
                  data-testid="input-username"
                />
                <p className="text-xs text-muted-foreground mt-1">
                  This will be unique and used for others to find you
                </p>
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
                  {...form.register("displayName")}
                  data-testid="input-display-name"
                />
                <p className="text-xs text-muted-foreground mt-1">
                  This is how your name will appear to others
                </p>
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
                {form.formState.errors.bio && (
                  <p className="text-sm text-destructive mt-1">
                    {form.formState.errors.bio.message}
                  </p>
                )}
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
