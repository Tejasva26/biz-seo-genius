import { useState } from "react";
import { Building2 } from "lucide-react";

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { joinLocation, saveProfile, splitLocation, useProfile } from "@/lib/seo-store";
import { isWebUrl, LIMITS } from "@/lib/validation";

const FIELDS = [
  { key: "businessName", label: "Business Name", hint: "e.g. Acme Digital", max: LIMITS.short, required: true },
  { key: "industry", label: "Industry", hint: "e.g. Digital Marketing", max: LIMITS.short, required: true },
  { key: "product", label: "Product / Service", hint: "e.g. SEO Services", max: LIMITS.medium, required: true },
  { key: "audience", label: "Target Audience", hint: "e.g. Small Businesses", max: LIMITS.medium, required: true },
  { key: "location", label: "Target Location", hint: "e.g. Delhi, India", max: LIMITS.short, required: true },
  { key: "website", label: "Website URL", hint: "e.g. https://example.com", max: 2048, required: false },
  { key: "focusTopic", label: "Primary SEO Topic", hint: "e.g. Local SEO", max: LIMITS.medium, required: false },
] as const;

type Draft = Record<(typeof FIELDS)[number]["key"], string>;

export function ProfileForm({ submitLabel, onSaved }: { submitLabel: string; onSaved: () => void }) {
  const profile = useProfile();
  const [draft, setDraft] = useState<Draft>(() => ({
    businessName: profile.businessName,
    industry: profile.industry,
    product: profile.product,
    audience: profile.audience,
    location: joinLocation(profile),
    website: profile.website,
    focusTopic: profile.focusTopic,
  }));
  const [errors, setErrors] = useState<Partial<Draft>>({});

  const submit = (event: React.FormEvent) => {
    event.preventDefault();

    const values = Object.fromEntries(
      Object.entries(draft).map(([key, value]) => [key, value.trim()]),
    ) as Draft;
    values.location = values.location
      .split(",")
      .map((part) => part.trim())
      .filter(Boolean)
      .join(", ");

    const found: Partial<Draft> = {};
    for (const field of FIELDS) {
      if (field.required && !values[field.key]) found[field.key] = `${field.label} is required.`;
    }
    if (values.website && !isWebUrl(values.website)) {
      found.website = "Enter a full address starting with http:// or https://.";
    }
    setErrors(found);
    if (Object.keys(found).length) return;

    const { location, ...rest } = values;
    saveProfile({ ...rest, ...splitLocation(location) });
    setDraft(values);
    onSaved();
  };

  return (
    <Card className="shadow-card">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <Building2 className="h-4 w-4 text-primary" />
          Business Details
        </CardTitle>
        <CardDescription>
          Saved in this browser and used by every generator. Fields marked optional can be left blank.
        </CardDescription>
      </CardHeader>

      <CardContent>
        <form noValidate onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
          {FIELDS.map((field) => (
            <div key={field.key} className="space-y-1.5">
              <Label htmlFor={`profile-${field.key}`}>
                {field.label}
                {!field.required && <span className="text-muted-foreground"> (optional)</span>}
              </Label>
              <Input
                id={`profile-${field.key}`}
                type={field.key === "website" ? "url" : "text"}
                value={draft[field.key]}
                autoComplete="off"
                maxLength={field.max}
                placeholder={field.hint}
                aria-required={field.required}
                aria-invalid={Boolean(errors[field.key])}
                onChange={(event) => {
                  setDraft({ ...draft, [field.key]: event.target.value });
                  setErrors({ ...errors, [field.key]: undefined });
                }}
              />
              {field.key === "focusTopic" && (
                <p className="text-xs text-muted-foreground">
                  Pre-fills Blog Topic until you type your own.
                </p>
              )}
              {errors[field.key] && (
                <p role="alert" className="text-xs text-destructive">
                  {errors[field.key]}
                </p>
              )}
            </div>
          ))}

          <div className="sm:col-span-2">
            <Button type="submit" className="w-full gradient-primary text-primary-foreground hover:opacity-90">
              {submitLabel}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
