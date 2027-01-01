import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";

import { AppLayout } from "@/components/layout/AppLayout";
import { ProfileForm } from "@/components/profile/ProfileForm";

export const Route = createFileRoute("/profile")({
  head: () => ({
    meta: [{ title: "Business Profile — RankForge AI" }],
    links: [{ rel: "canonical", href: "/profile" }],
  }),
  component: ProfilePage,
});

function ProfilePage() {
  return (
    <AppLayout title="Business Profile" subtitle="The business details shared by every generator">
      <div className="mx-auto max-w-3xl">
        <ProfileForm
          submitLabel="Save changes"
          onSaved={() => toast.success("Business Profile saved.")}
        />
      </div>
    </AppLayout>
  );
}
