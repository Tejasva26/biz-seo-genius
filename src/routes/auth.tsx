import { createFileRoute } from "@tanstack/react-router";

import { useState, type FormEvent } from "react";
import { useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth } from "@/lib/auth-context";

function getAuthError(error: unknown): string {
  const code =
    typeof error === "object" && error !== null && "code" in error
      ? String(error.code)
      : "";

  const messages: Record<string, string> = {
    "auth/invalid-email": "Please enter a valid email address.",
    "auth/user-not-found": "No account found with this email. Please sign up first.",
    "auth/wrong-password": "Incorrect password. Please try again.",
    "auth/invalid-credential": "Invalid email or password.",
    "auth/email-already-in-use": "This email is already registered. Please log in instead.",
    "auth/weak-password": "Password must contain at least 8 characters.",
    "auth/too-many-requests": "Too many attempts. Please try again later.",
    "auth/network-request-failed": "Network error. Check your internet connection.",
  };

  return messages[code] || "Something went wrong. Please try again.";
}

// Login wording only. Sign Up and Forgot Password keep the messages above.
// With email enumeration protection on, Firebase reports both a wrong password
// and an unknown email as "auth/invalid-credential".
function getLoginError(error: unknown): string {
  const code =
    typeof error === "object" && error !== null && "code" in error
      ? String(error.code)
      : "";

  const messages: Record<string, string> = {
    "auth/invalid-email": "Invalid mail",
    "auth/wrong-password": "Invalid password",
    "auth/invalid-credential": "Either mail or password is invalid. Not registered? Sign up instead",
    "auth/invalid-login-credentials": "Either mail or password is invalid. Not registered? Sign up instead",
    "auth/user-not-found": "This id is not registered, Sign up instead",
  };

  return messages[code] || getAuthError(error);
}

export const Route = createFileRoute("/auth")({
  component: AuthPage,
});

function AuthPage() {
  const navigate = useNavigate();
  const { signUp, logIn, resetPassword } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [loginError, setLoginError] = useState("");

  const handleLogin = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLoginError("");

    // The form uses noValidate so these messages replace the browser's pop-ups.
    const emailInput = event.currentTarget.elements.namedItem("email") as HTMLInputElement;

    if (!email.trim() || !emailInput.validity.valid) {
      setLoginError("Invalid mail");
      return;
    }

    if (!password) {
      setLoginError("Invalid password");
      return;
    }

    setLoading(true);

    try {
      await logIn(email.trim(), password);
      toast.success("Login successful!");
      await navigate({ to: "/" });
    } catch (error) {
      setLoginError(getLoginError(error));
    } finally {
      setLoading(false);
    }
  };

  const handleSignUp = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (password !== confirmPassword) {
      toast.error("Passwords do not match.");
      return;
    }

    if (password.length < 8) {
      toast.error("Password must contain at least 8 characters.");
      return;
    }

    if (password.length > 128) {
      toast.error("Password cannot exceed 128 characters.");
      return;
    }

    setLoading(true);

    try {
      await signUp(email.trim(), password);
      toast.success("Account created successfully!");
      await navigate({ to: "/" });
    } catch (error) {
      toast.error(getAuthError(error));
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4 py-10 text-foreground">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center">
          <h1 className="text-3xl font-bold tracking-tight">RankForge AI</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            SEO Content Studio
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-2xl">Welcome</CardTitle>
            <CardDescription>
              Log in or create an account to access your SEO workspace.
            </CardDescription>
          </CardHeader>

          <CardContent>
            <Tabs
              defaultValue="login"
              className="w-full"
              onValueChange={() => {
                // Nothing typed or auto-filled on one tab carries to the other.
                setEmail("");
                setPassword("");
                setConfirmPassword("");
                setLoginError("");
              }}
            >
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="login">Login</TabsTrigger>
                <TabsTrigger value="signup">Sign Up</TabsTrigger>
              </TabsList>

              <TabsContent value="login">
                <form onSubmit={handleLogin} noValidate className="mt-4 space-y-4">
                  <div className="space-y-2">
                    <label htmlFor="login-email" className="text-sm font-medium">
                      Email address
                    </label>
                    <Input
                      id="login-email"
                      name="email"
                      type="email"
                      placeholder="you@example.com"
                      value={email}
                      onChange={(event) => {
                        setEmail(event.target.value);
                        setLoginError("");
                      }}
                      autoComplete="username"
                      readOnly
                      onFocus={(event) => {
                        // Read-only until used, so the browser cannot pre-fill it.
                        event.target.readOnly = false;
                      }}
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <label htmlFor="login-password" className="text-sm font-medium">
                      Password
                    </label>
                    <Input
                      id="login-password"
                      type="password"
                      placeholder="Enter your password"
                      value={password}
                      onChange={(event) => {
                        setPassword(event.target.value);
                        setLoginError("");
                      }}
                      autoComplete="current-password"
                      readOnly
                      onFocus={(event) => {
                        // Read-only until used, so the browser cannot pre-fill it.
                        event.target.readOnly = false;
                      }}
                      required
                    />
                    {loginError && (
                      <p role="alert" className="text-center text-sm font-medium text-destructive">
                        {loginError}
                      </p>
                    )}
                  </div>

                  <div className="text-right">
                    <Button
                      type="button"
                      variant="link"
                      className="h-auto p-0"
                      onClick={() => void navigate({ to: "/forgot-password", search: { email: email.trim() } })}
                      disabled={loading}
                    >
                      Forgot Password?
                    </Button>
                  </div>

                  <Button type="submit" className="w-full" disabled={loading}>
                    {loading ? "Please wait..." : "Login"}
                  </Button>
                </form>
              </TabsContent>

              <TabsContent value="signup">
                <form onSubmit={handleSignUp} className="mt-4 space-y-4">
                  <div className="space-y-2">
                    <label htmlFor="signup-email" className="text-sm font-medium">
                      Email address
                    </label>
                    <Input
                      id="signup-email"
                      type="email"
                      placeholder="you@example.com"
                      value={email}
                      onChange={(event) => setEmail(event.target.value)}
                      autoComplete="off"
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <label htmlFor="signup-password" className="text-sm font-medium">
                      Password
                    </label>
                    <Input
                      id="signup-password"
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
                    <label htmlFor="confirm-password" className="text-sm font-medium">
                      Confirm password
                    </label>
                    <Input
                      id="confirm-password"
                      type="password"
                      placeholder="Re-enter your password"
                      value={confirmPassword}
                      onChange={(event) => setConfirmPassword(event.target.value)}
                      autoComplete="new-password"
                      minLength={8} maxLength={128}
                      required
                    />
                  </div>

                  <Button type="submit" className="w-full" disabled={loading}>
                    {loading ? "Creating account..." : "Create Account"}
                  </Button>
                </form>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>

        <p className="text-center text-xs text-muted-foreground">
          Your business profile and SEO workspace will be available after login.
        </p>
      </div>
    </main>
  );
}
