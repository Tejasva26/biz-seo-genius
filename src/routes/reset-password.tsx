import { useEffect, useState, type FormEvent } from "react";
import { createFileRoute } from "@tanstack/react-router";
import {
  confirmPasswordReset,
  verifyPasswordResetCode,
} from "firebase/auth";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { auth } from "@/lib/firebase";

export const Route = createFileRoute("/reset-password")({
  component: ResetPasswordPage,
});

function ResetPasswordPage() {
  const [actionCode, setActionCode] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [status, setStatus] = useState<"checking" | "ready" | "invalid" | "saving" | "success">("checking");
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    const verifyCode = async () => {
      const code = new URLSearchParams(window.location.search).get("oobCode");

      if (!auth || !code) {
        if (active) setStatus("invalid");
        return;
      }

      try {
        const verifiedEmail = await verifyPasswordResetCode(auth, code);

        if (active) {
          setActionCode(code);
          setEmail(verifiedEmail);
          setStatus("ready");
        }
      } catch {
        if (active) setStatus("invalid");
      }
    };

    void verifyCode();

    return () => {
      active = false;
    };
  }, []);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");

    if (password.length < 8) {
      setError("Password must contain at least 8 characters.");
      return;
    }

    if (password.length > 128) {
      setError("Password cannot exceed 128 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    if (!auth || !actionCode) {
      setStatus("invalid");
      return;
    }

    setStatus("saving");

    try {
      await confirmPasswordReset(auth, actionCode, password);
      setStatus("success");
    } catch (err) {
      console.error("PASSWORD RESET CONFIRMATION ERROR:", err);
      const code =
        typeof err === "object" && err !== null && "code" in err
          ? String(err.code)
          : "";

      setError(
        code === "auth/weak-password"
          ? "Choose a stronger password with at least 8 characters."
          : "This reset link is invalid or has expired. Request a new one.",
      );
      setStatus("ready");
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4 py-10 text-foreground">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center">
          <h1 className="text-3xl font-bold tracking-tight">RankForge AI</h1>
          <p className="mt-2 text-sm text-muted-foreground">SEO Content Studio</p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-2xl">
              {status === "success" ? "Password Updated" : "Reset Your Password"}
            </CardTitle>
            <CardDescription>
              {status === "checking"
                ? "Verifying your password reset link..."
                : status === "success"
                  ? "Your password has been changed successfully."
                  : status === "invalid"
                    ? "This password reset link is invalid, expired, or has already been used."
                    : "Choose a new password for your account."}
            </CardDescription>
          </CardHeader>

          <CardContent>
            {status === "checking" ? (
              <p className="text-sm text-muted-foreground">Please wait...</p>
            ) : status === "success" || status === "invalid" ? (
              <div className="space-y-4">
                {status === "success" && (
                  <p className="text-sm text-muted-foreground">
                    You can now log in using your new password.
                  </p>
                )}
                <Button
                  className="w-full"
                  onClick={() => window.location.assign("/auth")}
                >
                  Back to Login
                </Button>
                {status === "invalid" && (
                  <Button
                    variant="outline"
                    className="w-full"
                    onClick={() => window.location.assign("/forgot-password")}
                  >
                    Request a New Reset Link
                  </Button>
                )}
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Account email</label>
                  <Input value={email} readOnly />
                </div>

                <div className="space-y-2">
                  <label htmlFor="new-password" className="text-sm font-medium">
                    New password
                  </label>
                  <Input
                    id="new-password"
                    type="password"
                    placeholder="8 to 128 characters"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    autoComplete="new-password"
                    minLength={8} maxLength={128}
                    required
                  />
                </div>

                <div className="space-y-2">
                  <label htmlFor="confirm-new-password" className="text-sm font-medium">
                    Confirm new password
                  </label>
                  <Input
                    id="confirm-new-password"
                    type="password"
                    placeholder="Enter your new password again"
                    value={confirmPassword}
                    onChange={(event) => setConfirmPassword(event.target.value)}
                    autoComplete="new-password"
                    minLength={8} maxLength={128}
                    required
                  />
                </div>

                {error && (
                  <p role="alert" className="text-sm font-medium text-destructive">
                    {error}
                  </p>
                )}

                <Button type="submit" className="w-full" disabled={status === "saving"}>
                  {status === "saving" ? "Updating..." : "Update Password"}
                </Button>
              </form>
            )}
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
