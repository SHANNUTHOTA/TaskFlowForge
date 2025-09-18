import { useState } from "react";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { insertUserSchema } from "@shared/schema";
import { z } from "zod";
import { ArrowLeft, User, Lock, LogOut } from "lucide-react";
import { useLocation } from "wouter";

const profileUpdateSchema = insertUserSchema.partial().omit({ role: true, password: true });
const passwordChangeSchema = z.object({
  currentPassword: z.string().min(1, "Current password is required"),
  newPassword: z.string().min(8, "Password must be at least 8 characters"),
  confirmPassword: z.string(),
}).refine(data => data.newPassword === data.confirmPassword, {
  message: "Passwords don't match",
  path: ["confirmPassword"],
});

type ProfileUpdateForm = z.infer<typeof profileUpdateSchema>;
type PasswordChangeForm = z.infer<typeof passwordChangeSchema>;

export default function ProfilePage() {
  const { user, logoutMutation } = useAuth();
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const [activeTab, setActiveTab] = useState<"profile" | "password">("profile");

  const profileForm = useForm<ProfileUpdateForm>({
    resolver: zodResolver(profileUpdateSchema),
    defaultValues: {
      name: user?.name || "",
      username: user?.username || "",
      email: user?.email || "",
      phone: user?.phone || "",
      bio: user?.bio || "",
    },
  });

  const passwordForm = useForm<PasswordChangeForm>({
    resolver: zodResolver(passwordChangeSchema),
    defaultValues: {
      currentPassword: "",
      newPassword: "",
      confirmPassword: "",
    },
  });

  const updateProfileMutation = useMutation({
    mutationFn: async (data: ProfileUpdateForm) => {
      const res = await apiRequest("PUT", "/api/profile", data);
      return await res.json();
    },
    onSuccess: (updatedUser) => {
      queryClient.setQueryData(["/api/user"], updatedUser);
      toast({
        title: "Success",
        description: "Profile updated successfully",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const changePasswordMutation = useMutation({
    mutationFn: async (data: PasswordChangeForm) => {
      const { confirmPassword, ...passwordData } = data;
      const res = await apiRequest("PUT", "/api/profile", {
        password: passwordData.newPassword,
        currentPassword: passwordData.currentPassword,
      });
      return await res.json();
    },
    onSuccess: () => {
      passwordForm.reset();
      toast({
        title: "Success",
        description: "Password changed successfully",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleUpdateProfile = (data: ProfileUpdateForm) => {
    updateProfileMutation.mutate(data);
  };

  const handleChangePassword = (data: PasswordChangeForm) => {
    changePasswordMutation.mutate(data);
  };

  const handleBack = () => {
    if (user?.role === "admin") {
      setLocation("/admin/dashboard");
    } else if (user?.role === "manager") {
      setLocation("/manager/dashboard");
    } else if (user?.role === "student") {
      setLocation("/student/dashboard");
    }
  };

  const getRoleColor = (role: string) => {
    switch (role) {
      case "admin": return "default";
      case "manager": return "secondary";
      case "student": return "outline";
      default: return "outline";
    }
  };

  if (!user) return null;

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="bg-card border-b border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-4">
              <Button
                variant="ghost"
                size="sm"
                onClick={handleBack}
                data-testid="button-back"
              >
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back to Dashboard
              </Button>
              <h1 className="text-xl font-bold text-primary">Profile Settings</h1>
            </div>
            <div className="flex items-center space-x-4">
              <div className="text-right">
                <div className="text-sm font-medium text-foreground" data-testid="text-username">
                  {user.name}
                </div>
                <div className="text-xs text-muted-foreground">
                  <Badge variant={getRoleColor(user.role) as any} className="text-xs">
                    {user.role}
                  </Badge>
                </div>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => logoutMutation.mutate()}
                data-testid="button-logout"
              >
                <LogOut className="h-4 w-4 mr-2" />
                Logout
              </Button>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h2 className="text-2xl font-bold text-foreground mb-2">Profile Settings</h2>
          <p className="text-muted-foreground">
            Manage your account information and preferences
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Profile Card */}
          <div className="lg:col-span-1">
            <Card>
              <CardContent className="pt-6">
                <div className="text-center">
                  <div className="w-24 h-24 bg-primary rounded-full flex items-center justify-center text-primary-foreground text-2xl font-bold mx-auto mb-4">
                    {user.name.charAt(0).toUpperCase()}
                  </div>
                  <h3 className="text-lg font-semibold text-foreground" data-testid="text-profile-name">
                    {user.name}
                  </h3>
                  <p className="text-muted-foreground" data-testid="text-profile-email">
                    {user.email}
                  </p>
                  <Badge variant={getRoleColor(user.role) as any} className="mt-2">
                    {user.role}
                  </Badge>

                  <div className="mt-4 pt-4 border-t border-border">
                    <div className="text-sm text-muted-foreground">Member since</div>
                    <div className="font-medium" data-testid="text-member-since">
                      {new Date(user.createdAt).toLocaleDateString()}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Settings Tabs */}
          <div className="lg:col-span-2">
            <div className="space-y-6">
              {/* Tab Navigation */}
              <div className="flex space-x-1 rounded-lg bg-muted p-1">
                <Button
                  variant={activeTab === "profile" ? "default" : "ghost"}
                  size="sm"
                  className="flex-1"
                  onClick={() => setActiveTab("profile")}
                  data-testid="tab-profile"
                >
                  <User className="h-4 w-4 mr-2" />
                  Personal Info
                </Button>
                <Button
                  variant={activeTab === "password" ? "default" : "ghost"}
                  size="sm"
                  className="flex-1"
                  onClick={() => setActiveTab("password")}
                  data-testid="tab-password"
                >
                  <Lock className="h-4 w-4 mr-2" />
                  Password
                </Button>
              </div>

              {/* Profile Information Tab */}
              {activeTab === "profile" && (
                <Card>
                  <CardHeader>
                    <CardTitle>Personal Information</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <form onSubmit={profileForm.handleSubmit(handleUpdateProfile)} className="space-y-4">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label htmlFor="profile-name">Full Name</Label>
                          <Input
                            id="profile-name"
                            {...profileForm.register("name")}
                            data-testid="input-profile-name"
                          />
                          {profileForm.formState.errors.name && (
                            <p className="text-sm text-destructive">
                              {profileForm.formState.errors.name.message}
                            </p>
                          )}
                        </div>

                        <div className="space-y-2">
                          <Label htmlFor="profile-username">Username</Label>
                          <Input
                            id="profile-username"
                            {...profileForm.register("username")}
                            data-testid="input-profile-username"
                          />
                          {profileForm.formState.errors.username && (
                            <p className="text-sm text-destructive">
                              {profileForm.formState.errors.username.message}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="profile-email">Email Address</Label>
                        <Input
                          id="profile-email"
                          type="email"
                          {...profileForm.register("email")}
                          data-testid="input-profile-email"
                        />
                        {profileForm.formState.errors.email && (
                          <p className="text-sm text-destructive">
                            {profileForm.formState.errors.email.message}
                          </p>
                        )}
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="profile-phone">Phone Number</Label>
                        <Input
                          id="profile-phone"
                          type="tel"
                          placeholder="+1 (555) 123-4567"
                          {...profileForm.register("phone")}
                          data-testid="input-profile-phone"
                        />
                        {profileForm.formState.errors.phone && (
                          <p className="text-sm text-destructive">
                            {profileForm.formState.errors.phone.message}
                          </p>
                        )}
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="profile-bio">Bio</Label>
                        <Textarea
                          id="profile-bio"
                          rows={4}
                          placeholder="Tell us about yourself..."
                          className="resize-none"
                          {...profileForm.register("bio")}
                          data-testid="textarea-profile-bio"
                        />
                        {profileForm.formState.errors.bio && (
                          <p className="text-sm text-destructive">
                            {profileForm.formState.errors.bio.message}
                          </p>
                        )}
                      </div>

                      <div className="flex justify-end space-x-4 pt-4">
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => profileForm.reset()}
                          data-testid="button-reset-profile"
                        >
                          Reset
                        </Button>
                        <Button
                          type="submit"
                          disabled={updateProfileMutation.isPending}
                          data-testid="button-save-profile"
                        >
                          {updateProfileMutation.isPending ? "Saving..." : "Save Changes"}
                        </Button>
                      </div>
                    </form>
                  </CardContent>
                </Card>
              )}

              {/* Change Password Tab */}
              {activeTab === "password" && (
                <Card>
                  <CardHeader>
                    <CardTitle>Change Password</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <form onSubmit={passwordForm.handleSubmit(handleChangePassword)} className="space-y-4">
                      <div className="space-y-2">
                        <Label htmlFor="current-password">Current Password</Label>
                        <Input
                          id="current-password"
                          type="password"
                          {...passwordForm.register("currentPassword")}
                          data-testid="input-current-password"
                        />
                        {passwordForm.formState.errors.currentPassword && (
                          <p className="text-sm text-destructive">
                            {passwordForm.formState.errors.currentPassword.message}
                          </p>
                        )}
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="new-password">New Password</Label>
                        <Input
                          id="new-password"
                          type="password"
                          {...passwordForm.register("newPassword")}
                          data-testid="input-new-password"
                        />
                        <p className="text-xs text-muted-foreground">
                          Must be at least 8 characters with uppercase, lowercase, and number
                        </p>
                        {passwordForm.formState.errors.newPassword && (
                          <p className="text-sm text-destructive">
                            {passwordForm.formState.errors.newPassword.message}
                          </p>
                        )}
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="confirm-new-password">Confirm New Password</Label>
                        <Input
                          id="confirm-new-password"
                          type="password"
                          {...passwordForm.register("confirmPassword")}
                          data-testid="input-confirm-new-password"
                        />
                        {passwordForm.formState.errors.confirmPassword && (
                          <p className="text-sm text-destructive">
                            {passwordForm.formState.errors.confirmPassword.message}
                          </p>
                        )}
                      </div>

                      <div className="flex justify-end pt-4">
                        <Button
                          type="submit"
                          disabled={changePasswordMutation.isPending}
                          data-testid="button-change-password"
                        >
                          {changePasswordMutation.isPending ? "Updating..." : "Update Password"}
                        </Button>
                      </div>
                    </form>
                  </CardContent>
                </Card>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
