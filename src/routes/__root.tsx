import { Toaster } from "@/components/ui/sonner";
import { useAuth } from "../lib/auth-context";
import { AuthProvider } from "../lib/auth-context";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  useRouterState,
  useNavigate,
  HeadContent,
  Scripts,
} from "@tanstack/react-router";
import { useEffect, useState, type ReactNode, useRef } from "react";

import { ProfileSetup } from "../components/profile/ProfileSetup";
import { isProfileComplete, migrateProfile, useProfile } from "../lib/seo-store";
import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">
          Page not found
        </h2>
        <p className="mt-2 text-sm text-muted-foreground">
          The page you're looking for doesn't exist or has been moved.
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Go home
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({
  error: caughtError,
  reset,
}: {
  error: unknown;
  reset: () => void;
}) {
  const error =
    caughtError instanceof Error
      ? caughtError
      : new Error(String(caughtError));

  console.error(error);
  const router = useRouter();

  useEffect(() => {
    reportLovableError(error, {
      boundary: "tanstack_root_error_component",
    });
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          This page didn't load
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Something went wrong on our end. You can try refreshing or head back home.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Try again
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            Go home
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route =
  createRootRouteWithContext<{ queryClient: QueryClient }>()({
    head: () => ({
      meta: [
        { charSet: "utf-8" },
        { name: "viewport", content: "width=device-width, initial-scale=1" },
       { title: "RankForge AI" },
        {
          name: "description",
          content: "AI-powered SEO content generation and optimization platform.",
        },
        { name: "author", content: "Lovable" },
        { property: "og:title", content: "Lovable App" },
        {
          property: "og:description",
          content: "AI-powered SEO content generation and optimization platform.",
        },
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: "summary" },
        { name: "twitter:site", content: "@Lovable" },
      ],
      links: [
        {
          rel: "stylesheet",
          href: appCss,
        },
      ],
    }),
    shellComponent: RootShell,
    component: RootComponent,
    notFoundComponent: NotFoundComponent,
    errorComponent: ErrorComponent,
  });

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function () {
                try {
                  var stored = localStorage.getItem("theme");
                  var isDark = stored === "dark";
                  document.documentElement.classList.toggle("dark", isDark);
                } catch {
                  document.documentElement.classList.remove("dark");
                }
              })();
            `,
          }}
        />
        <HeadContent />
      </head>
      <body>
  <AuthProvider>
    {children}
  </AuthProvider>
  <Toaster position="top-right" richColors />
  <Scripts />
</body>
    </html>
  );
}


function RootComponent() {
  const { queryClient } = Route.useRouteContext();

  const { user, loading: authLoading } = useAuth();

  const pathname = useRouterState({
    select: (state) => state.location.pathname,
  });

  // pathname changes before <Outlet /> swaps pages, so check the mounted route.
  const isPublicAuthRouteMounted = useRouterState({
    select: (state) => state.matches.some((match) => ["/auth", "/forgot-password", "/reset-password"].includes(match.routeId)),
  });

  const navigate = useNavigate();
  const router = useRouter();
  const { logOut } = useAuth();

  // Browser history for the Back button: Login, then Business Profile, then
  // the Dashboard and generators. "loginGate" marks the Login step.
  const isSetupEntry = useRouterState({
    select: (state) =>
      "profileSetup" in state.location.state || "loginGate" in state.location.state,
  });

  // Set once a navigation has finished, unlike location.pathname.
  const settledPath = useRouterState({ select: (state) => state.resolvedLocation?.pathname });

  // Going back to the Login step signs out. Registered once, because the router
  // re-renders during "popstate" and would drop a re-added listener.
  const logOutRef = useRef(logOut);
  logOutRef.current = logOut;

  useEffect(() => {
    const handleBack = () => {
      if (window.history.state?.loginGate) void logOutRef.current();
    };

    window.addEventListener("popstate", handleBack);
    return () => window.removeEventListener("popstate", handleBack);
  }, []);

  const profile = useProfile();

  const [confirmed, setConfirmed] = useState(false);

  useEffect(() => {
    if (authLoading) return;

    if (!user) {
      setConfirmed(false);

      if (!["/auth", "/forgot-password", "/reset-password"].includes(pathname)) {
        void navigate({ to: "/auth", replace: true });
      }

      return;
    }

    if (pathname === "/auth") {
      void navigate({ to: "/", replace: true });
      return;
    }

    migrateProfile();
  }, [authLoading, user, pathname, navigate]);

  // After login, add the two steps that Back walks through.
  useEffect(() => {
    if (!user || confirmed || settledPath !== "/") return;
    if (window.history.state?.profileSetup || window.history.state?.loginGate) return;

    router.history.replace("/", { loginGate: true });
    router.history.flush(); // otherwise the push below would overwrite it
    router.history.push("/", { profileSetup: true });
  }, [user, confirmed, settledPath, router]);

  if (authLoading) {
    return <div className="min-h-screen bg-background" />;
  }

  if (!user) {
    if (isPublicAuthRouteMounted) {
      return (
        <QueryClientProvider client={queryClient}>
          <Outlet />
        </QueryClientProvider>
      );
    }

    return <div className="min-h-screen bg-background" />;
  }

  if (pathname === "/auth") {
    return <div className="min-h-screen bg-background" />;
  }

  return (
    <QueryClientProvider client={queryClient}>
      {confirmed && !isSetupEntry && isProfileComplete(profile) ? (
        <Outlet />
      ) : (
        <ProfileSetup onDone={() => setConfirmed(true)} />
      )}
    </QueryClientProvider>
  );
}


