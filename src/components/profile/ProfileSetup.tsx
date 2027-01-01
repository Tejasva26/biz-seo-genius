import { useNavigate } from "@tanstack/react-router";
import { Sparkles } from "lucide-react";

import { ProfileForm } from "@/components/profile/ProfileForm";
import { isProfileComplete, useProfile } from "@/lib/seo-store";

// The first screen on every open or reload, shown until the profile is confirmed.
export function ProfileSetup({ onDone }: { onDone: () => void }) {
  const navigate = useNavigate();
  const saved = isProfileComplete(useProfile());

  return (
    <main className="min-h-screen bg-background px-4 py-10 text-foreground">
      <div className="mx-auto max-w-3xl space-y-6">
        <div className="text-center">
          <div className="mx-auto mb-3 grid h-11 w-11 place-items-center rounded-lg gradient-primary shadow-elegant">
            <Sparkles className="h-5 w-5 text-primary-foreground" />
          </div>
          <h1 className="text-2xl font-semibold tracking-tight">Let's Set Up Your Business Profile</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {saved
              ? "Check your saved details, change anything that is out of date, then continue."
              : "Enter your business details once. All generators will use them."}
          </p>
        </div>

        <ProfileForm
          submitLabel={saved ? "Save and continue to dashboard" : "Save and open dashboard"}
          onSaved={() => {
            onDone();
            // A new history entry, so Back from the Dashboard returns to this screen.
            void navigate({ to: "/", replace: false });
          }}
        />
      </div>
    </main>
  );
}
