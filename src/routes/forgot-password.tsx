import { useState, type FormEvent } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/lib/auth-context";

export const Route = createFileRoute("/forgot-password")({
  validateSearch: (search: Record<string, unknown>) => ({
    email: typeof search.email === "string" ? search.email : "",
  }),
  component: ForgotPasswordPage,
});

function ForgotPasswordPage() {
  const { resetPassword } = useAuth();
  const { email: originalEmail } = Route.useSearch();
  const [email, setEmail] = useState(originalEmail);
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();

    if (!originalEmail.trim()) {
      setError("Please return to Login and enter your email address first.");
      return;
    }

    if (email.trim().toLowerCase() !== originalEmail.trim().toLowerCase()) {
      setError("The email address must match the one entered on the Login page.");
      return;
    }

    setError("");
    setLoading(true);

    try {
      await resetPassword(email.trim());
      setSent(true);
    } catch (err) {
      const code =
        typeof err === "object" && err !== null && "code" in err
          ? String(err.code)
          : "";

      setError(
        code === "auth/invalid-email"
          ? "Please enter a valid email address."
          : code === "auth/too-many-requests"
            ? "Too many attempts. Please try again later."
            : "Unable to send the reset email. Please check your details and try again.",
      );
    } finally {
      setLoading(false);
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
            <CardTitle className="text-2xl">Forgot Password?</CardTitle>
            <CardDescription>
              Enter the email address associated with your account. We’ll send
              instructions to reset your password.
            </CardDescription>
          </CardHeader>

          <CardContent>
            {sent ? (
              <div className="space-y-4">
                <p role="status" className="text-sm text-foreground">
                  If an account exists for <strong>{email.trim()}</strong>, a
                  password reset email has been sent. Check your inbox and spam
                  folder.
                </p>
                <Button
                  className="w-full"
                  onClick={() => window.location.assign("/auth")}
                >
                  Back to Login
                </Button>
                <Button
                  variant="outline"
                  className="w-full"
                  disabled={loading}
                  onClick={() => setSent(false)}
                >
                  Use another email
                </Button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-2">
                  <label htmlFor="reset-email" className="text-sm font-medium">
                    Email address
                  </label>
                  <Input
                    id="reset-email"
                    type="email"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    autoComplete="email"
                    required
                  />
                </div>

                {error && (
                  <p role="alert" className="text-sm font-medium text-destructive text-center">
                    {error}
                  </p>
                )}

                <Button type="submit" className="w-full" disabled={loading}>
                  {loading ? "Sending..." : "Send Reset Link"}
                </Button>

                <Button
                  type="button"
                  variant="link"
                  className="w-full"
                  onClick={() => window.location.assign("/auth")}
                >
                  Back to Login
                </Button>
              </form>
            )}
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
