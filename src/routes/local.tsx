
import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { AppLayout } from "@/components/layout/AppLayout";
import { GenerateSkeleton } from "@/components/seo/GenerateSkeleton";
import { CopyButton } from "@/components/seo/CopyButton";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Sparkles, MapPin } from "lucide-react";
import type { LocalSeoInput, LocalSeoPack } from "@/lib/mock-seo";
import { generateLocalSeoAI } from "@/lib/api/example.functions";
import {
  useGenerator,
  useProfile,
  trackGeneration,
} from "@/lib/seo-store";
import { SavedResults } from "@/components/seo/SavedResults";
import { toast } from "sonner";
import { LIMITS, missingFieldsMessage } from "@/lib/validation";
import { motion } from "framer-motion";

export const Route = createFileRoute("/local")({
  head: () => ({
    meta: [
      { title: "Local SEO Generator — RankForge AI" },
      {
        name: "description",
        content:
          "Generate city + service local SEO landing pages, meta, and FAQs.",
      },
    ],
    links: [{ rel: "canonical", href: "/local" }],
  }),
  component: LocalPage,
});

function LocalPage() {
  const profile = useProfile();

  const [form, setForm] = useState<LocalSeoInput>({
    city: "",
    state: "",
    country: "",
    service: "",
    businessName: "",
  });

  const {
    result: pack,
    loading,
    ready,
    generate,
  } = useGenerator<LocalSeoPack>("local");

  const [formError, setFormError] = useState("");

  // The saved Business Profile is the source of truth.
  // Changes made there automatically appear in this form.
  useEffect(() => {
    setForm({
      city: profile.city,
      state: profile.state,
      country: profile.country,
      service: profile.product,
      businessName: profile.businessName,
    });
  }, [
    profile.city,
    profile.state,
    profile.country,
    profile.product,
    profile.businessName,
  ]);

  // Local edits affect only this form, not the shared business profile.
  const updateField = (key: keyof LocalSeoInput, value: string) => {
    setForm((previous) => ({
      ...previous,
      [key]: value,
    }));
  };

  const run = async (e: React.FormEvent) => {
    e.preventDefault();

    const message = missingFieldsMessage([
      ["Business Name", profile.businessName],
      ["Industry", profile.industry],
      ["Product / Service", profile.product],
      ["Target Audience", profile.audience],
      ["Target Location", profile.city],
      ["Service", form.service],
      ["City", form.city],
    ]);
    setFormError(message);
    if (message) return;

    try {
      const data = { ...form, businessName: profile.businessName };
      const result = await generate(
        () => generateLocalSeoAI({ data }),
        data,
        (v) => ({ type: "Local SEO", title: v.title, counts: { localPacks: 1 } }),
      );

      if (result) {
        trackGeneration("Local SEO", result.title, {
          localPacks: 1,
        });
      }
    } catch (error) {
      console.error("Local SEO generation failed:", error);

      toast.error(
        error instanceof Error
          ? error.message
          : "Failed to generate Local SEO content. Please try again."
      );
    }
  };

  return (
    <AppLayout
      title="Local SEO"
      subtitle="City-specific landing copy, meta, and FAQs"
    >
      <div className="grid gap-6 lg:grid-cols-[380px,1fr]">
        <Card className="shadow-card">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Sparkles className="h-4 w-4 text-primary" />
              Local Brief
            </CardTitle>
            <CardDescription>
              Filled from your{" "}
              <Link to="/profile" className="text-primary underline">
                Business Profile
              </Link>
              . Service and location can be customized for this brief only.
            </CardDescription>
          </CardHeader>

          <CardContent>
            <form noValidate onSubmit={run} className="space-y-4">
              {(
                [
                  "businessName",
                  "service",
                  "city",
                  "state",
                  "country",
                ] as const
              ).map((key) => (
                <div key={key} className="space-y-1.5">
                  <Label htmlFor={key} className="capitalize">
                    {key.replace(/([A-Z])/g, " $1")}
                  </Label>

                  <Input
                    id={key}
                    autoComplete="off"
                    placeholder={
                      {
                        businessName: "e.g. Bright Solutions",
                        service: "e.g. SEO and Content Marketing",
                        city: "e.g. New Delhi",
                        state: "e.g. Delhi",
                        country: "e.g. India",
                      }[key]
                    }
                    readOnly={key === "businessName"}
                    aria-invalid={Boolean(formError) && !form[key]?.trim() && ["city", "service"].includes(key)}
                    maxLength={
                      key === "service" ? LIMITS.medium : LIMITS.short
                    }
                    value={form[key]}
                    onChange={(e) => updateField(key, e.target.value)}
                  />
                </div>
              ))}

              {formError && (
                <p role="alert" className="text-sm text-destructive">
                  {formError}
                </p>
              )}

              <Button
                type="submit"
                disabled={loading}
                className="w-full gradient-primary text-primary-foreground hover:opacity-90"
              >
                {loading ? "Generating..." : "Generate Local SEO Pack"}
              </Button>
            </form>
          </CardContent>
        </Card>

        <div className="space-y-6">
          {loading && <GenerateSkeleton />}

          {ready && !loading && !pack && (
            <Card className="shadow-card">
              <CardContent className="flex flex-col items-center justify-center py-16 text-center text-muted-foreground">
                <MapPin className="mb-3 h-10 w-10 opacity-40" />
                <p className="text-sm">
                  Submit the brief to generate location-optimized content.
                </p>
              </CardContent>
            </Card>
          )}

          {pack && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-4"
            >
              <Card className="shadow-card">
                <CardHeader className="flex flex-row items-start justify-between">
                  <div>
                    <CardTitle className="text-base">
                      Local SEO Title
                    </CardTitle>
                    <CardDescription>
                      H1 for the landing page.
                    </CardDescription>
                  </div>
                  <CopyButton text={pack.title} />
                </CardHeader>

                <CardContent>
                  <h2 className="text-xl font-semibold">{pack.title}</h2>
                </CardContent>
              </Card>

              <Card className="shadow-card">
                <CardHeader className="flex flex-row items-start justify-between">
                  <div>
                    <CardTitle className="text-base">
                      Landing Page Copy
                    </CardTitle>
                    <CardDescription>
                      Above-the-fold body, location optimized.
                    </CardDescription>
                  </div>
                  <CopyButton text={pack.landingCopy} />
                </CardHeader>

                <CardContent>
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    {pack.landingCopy}
                  </p>
                </CardContent>
              </Card>

              <Card className="shadow-card">
                <CardHeader className="flex flex-row items-start justify-between">
                  <div>
                    <CardTitle className="text-base">
                      Meta Description
                    </CardTitle>
                    <CardDescription>
                      {pack.metaDescription.length}/160 chars
                    </CardDescription>
                  </div>
                  <CopyButton text={pack.metaDescription} />
                </CardHeader>

                <CardContent>
                  <p className="text-sm">{pack.metaDescription}</p>
                </CardContent>
              </Card>

              <Card className="shadow-card">
                <CardHeader>
                  <CardTitle className="text-base">Local FAQs</CardTitle>
                  <CardDescription>
                    Schema-ready Q&A for the page.
                  </CardDescription>
                </CardHeader>

                <CardContent className="space-y-3">
                  {pack.faqs.map((f, i) => (
                    <div key={i} className="rounded-lg border p-3">
                      <p className="text-sm font-medium">{f.q}</p>
                      <p className="mt-1 text-sm text-muted-foreground">
                        {f.a}
                      </p>
                    </div>
                  ))}
                </CardContent>
              </Card>
            </motion.div>
          )}
        </div>
      </div>
      <SavedResults generator="local" />
    </AppLayout>
  );
}
