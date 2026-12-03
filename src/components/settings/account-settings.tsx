"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { KeyRound, UserRound } from "lucide-react";
import { toast } from "sonner";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PasswordInput } from "@/components/auth/password-input";
import { LoadingButton } from "@/components/loading-button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Avatar } from "@/components/ui/avatar";
import type { SafeUser } from "@/lib/auth";

export function AccountSettings({ user }: { user: SafeUser }) {
  const router = useRouter();
  const [profileLoading, setProfileLoading] = React.useState(false);
  const [passwordLoading, setPasswordLoading] = React.useState(false);
  const [profileError, setProfileError] = React.useState<string | null>(null);
  const [passwordError, setPasswordError] = React.useState<string | null>(null);
  const [profileImage, setProfileImage] = React.useState(
    user.profileImage?.secureUrl ?? "",
  );

  async function updateProfile(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setProfileLoading(true);
    setProfileError(null);
    const data = new FormData(event.currentTarget);
    try {
      const response = await fetch("/api/account", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: data.get("name"),
          email: data.get("email"),
          profileImageUrl: profileImage || null,
          currentPassword: data.get("currentPassword") || undefined,
        }),
      });
      const json = (await response.json()) as { error?: string };
      if (!response.ok) {
        setProfileError(json.error ?? "Could not update your account.");
        return;
      }
      toast.success("Account updated.");
      router.refresh();
    } catch {
      setProfileError("Network error. Please try again.");
    } finally {
      setProfileLoading(false);
    }
  }

  async function updatePassword(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPasswordLoading(true);
    setPasswordError(null);
    const data = new FormData(event.currentTarget);
    const newPassword = String(data.get("newPassword") ?? "");
    const confirm = String(data.get("confirmPassword") ?? "");
    if (newPassword !== confirm) {
      setPasswordError("Passwords do not match.");
      setPasswordLoading(false);
      return;
    }
    try {
      const response = await fetch("/api/account", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentPassword: data.get("currentPassword"),
          newPassword,
        }),
      });
      const json = (await response.json()) as { error?: string };
      if (!response.ok) {
        setPasswordError(json.error ?? "Could not change your password.");
        return;
      }
      toast.success("Password changed. Other sessions have been signed out.");
      event.currentTarget.reset();
      router.refresh();
    } catch {
      setPasswordError("Network error. Please try again.");
    } finally {
      setPasswordLoading(false);
    }
  }

  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <UserRound className="h-4 w-4 text-primary" /> Profile
          </CardTitle>
          <CardDescription>
            This is the identity shown across your workspace.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={updateProfile} className="space-y-4">
            {profileError ? <Alert variant="error">{profileError}</Alert> : null}
            <div className="flex items-center gap-3">
              <Avatar name={user.name} src={profileImage} className="h-12 w-12" />
              <div className="text-sm">
                <p className="font-medium">{user.name}</p>
                <p className="text-muted-foreground">{user.email}</p>
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="account-name">Full name</Label>
              <Input
                id="account-name"
                name="name"
                defaultValue={user.name}
                minLength={2}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="account-email">Email address</Label>
              <Input
                id="account-email"
                name="email"
                type="email"
                defaultValue={user.email}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="profile-image">Profile image URL</Label>
              <Input
                id="profile-image"
                value={profileImage}
                onChange={(event) => setProfileImage(event.target.value)}
                placeholder="https://…"
                type="url"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="profile-current">Current password</Label>
              <PasswordInput
                id="profile-current"
                name="currentPassword"
                autoComplete="current-password"
                placeholder="Required only when changing email"
              />
            </div>
            <LoadingButton type="submit" loading={profileLoading}>
              Save profile
            </LoadingButton>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <KeyRound className="h-4 w-4 text-primary" /> Password
          </CardTitle>
          <CardDescription>
            Changing your password signs out every other session.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={updatePassword} className="space-y-4">
            {passwordError ? <Alert variant="error">{passwordError}</Alert> : null}
            <div className="space-y-2">
              <Label htmlFor="password-current">Current password</Label>
              <PasswordInput
                id="password-current"
                name="currentPassword"
                autoComplete="current-password"
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password-new">New password</Label>
              <PasswordInput
                id="password-new"
                name="newPassword"
                autoComplete="new-password"
                minLength={10}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password-confirm">Confirm new password</Label>
              <PasswordInput
                id="password-confirm"
                name="confirmPassword"
                autoComplete="new-password"
                minLength={10}
                required
              />
            </div>
            <LoadingButton type="submit" loading={passwordLoading}>
              Change password
            </LoadingButton>
            <p className="text-xs text-muted-foreground">
              At least 10 characters, including a letter and a number.
            </p>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
