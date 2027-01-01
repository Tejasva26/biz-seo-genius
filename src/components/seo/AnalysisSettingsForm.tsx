
import { useEffect, useState } from "react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { BarChart3, CheckCircle2 } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { useProfile, userKey } from "@/lib/seo-store";
import { isWebUrl, missingFieldsMessage } from "@/lib/validation";

export type SeoAnalysisGoal = "Traffic" | "Leads" | "Sales" | "Brand";
export type SeoAnalysisDepth =
  | "Quick audit"
  | "Standard audit"
  | "Deep crawl";

export interface SeoAnalysisSettings {
  websiteUrl: string;
  targetLocation: string;
  focusKeyword: string;
  industry: string;
  primaryGoal: SeoAnalysisGoal;
  analysisDepth: SeoAnalysisDepth;
  includeCompetitors: boolean;
  includeLocalSeo: boolean;
  includeTechnicalAudit: boolean;
  pageTypes: string;
  notes: string;
}

export const defaultSeoAnalysisSettings: SeoAnalysisSettings = {
  websiteUrl: "",
  targetLocation: "",
  focusKeyword: "",
  industry: "",
  primaryGoal: "Leads",
  analysisDepth: "Standard audit",
  includeCompetitors: true,
  includeLocalSeo: true,
  includeTechnicalAudit: true,
  pageTypes: "",
  notes: "",
};

const STORAGE_KEY = "seo_analysis_settings_v1";

export function readSeoAnalysisSettings(): SeoAnalysisSettings {
  if (typeof window === "undefined") {
    return defaultSeoAnalysisSettings;
  }

  try {
    const raw = window.localStorage.getItem(userKey(STORAGE_KEY));

    if (!raw) return defaultSeoAnalysisSettings;

    const settings: SeoAnalysisSettings = {
      ...defaultSeoAnalysisSettings,
      ...JSON.parse(raw),
    };

    // Earlier versions filled this sample in automatically.
    if (settings.pageTypes === "Homepage, service pages, blog posts") {
      settings.pageTypes = "";
    }

    return settings;
  } catch {
    return defaultSeoAnalysisSettings;
  }
}

export function saveSeoAnalysisSettings(settings: SeoAnalysisSettings) {
  if (typeof window === "undefined") return;

  try {
    window.localStorage.setItem(userKey(STORAGE_KEY), JSON.stringify(settings));
  } catch {
    console.warn("Could not save analysis settings.");
  }
}

export function AnalysisSettingsForm() {
  const profile = useProfile();

  const [settings, setSettings] = useState<SeoAnalysisSettings>(
    () => readSeoAnalysisSettings()
  );

  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");

  // Keep business-related fields synchronized with the Business Profile.
  // Preserve all independent SEO analysis preferences.
  useEffect(() => {
    const location = [
      profile.city,
      profile.state,
      profile.country,
    ]
      .filter(Boolean)
      .join(", ");

    setSettings((current) => ({
      ...current,
      websiteUrl: profile.website,
      targetLocation: location,
      industry: profile.industry,
    }));

    setSaved(false);
  }, [
    profile.website,
    profile.city,
    profile.state,
    profile.country,
    profile.industry,
  ]);

  const updateField = <K extends keyof SeoAnalysisSettings>(
    key: K,
    value: SeoAnalysisSettings[K]
  ) => {
    setSettings((current) => ({
      ...current,
      [key]: value,
    }));

    setSaved(false);
  };

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const message = missingFieldsMessage([
      ["Business Name", profile.businessName],
      ["Industry", profile.industry],
      ["Product / Service", profile.product],
      ["Target Audience", profile.audience],
      ["Target Location", settings.targetLocation],
      ["Website URL (add it in Business Profile)", isWebUrl(profile.website) ? profile.website : ""],
      ["Focus keyword", settings.focusKeyword],
    ]);
    setError(message);
    if (message) return;

    saveSeoAnalysisSettings(settings);
    setSaved(true);
  };

  return (
    <Card className="shadow-card">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <BarChart3 className="h-4 w-4 text-primary" />
          SEO Analysis Settings
        </CardTitle>
        <CardDescription>
          Business information comes from your{" "}
          <Link to="/profile" className="text-primary underline">
            Business Profile
          </Link>
          . Configure the audit inputs and SEO goals for your recommendations.
        </CardDescription>
      </CardHeader>

      <CardContent>
        <form noValidate onSubmit={handleSubmit} className="space-y-5">
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="websiteUrl">Website URL</Label>
              <Input
                id="websiteUrl"
                value={settings.websiteUrl}
                readOnly
                placeholder="Add website URL in Business Profile"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="targetLocation">Target location</Label>
              <Input
                id="targetLocation"
                value={settings.targetLocation}
                readOnly
                placeholder="Add location in Business Profile"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="focusKeyword">Focus keyword</Label>
              <Input
                id="focusKeyword"
                value={settings.focusKeyword}
                onChange={(event) =>
                  updateField("focusKeyword", event.target.value)
                }
                placeholder="e.g. SEO services"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="industry">Industry</Label>
              <Input
                id="industry"
                value={settings.industry}
                readOnly
                placeholder="Add industry in Business Profile"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="primaryGoal">Primary goal</Label>
              <Select
                value={settings.primaryGoal}
                onValueChange={(value: SeoAnalysisGoal) =>
                  updateField("primaryGoal", value)
                }
              >
                <SelectTrigger id="primaryGoal">
                  <SelectValue placeholder="Choose a goal" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Traffic">Traffic</SelectItem>
                  <SelectItem value="Leads">Leads</SelectItem>
                  <SelectItem value="Sales">Sales</SelectItem>
                  <SelectItem value="Brand">Brand</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="analysisDepth">Audit depth</Label>
              <Select
                value={settings.analysisDepth}
                onValueChange={(value: SeoAnalysisDepth) =>
                  updateField("analysisDepth", value)
                }
              >
                <SelectTrigger id="analysisDepth">
                  <SelectValue placeholder="Choose depth" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Quick audit">Quick audit</SelectItem>
                  <SelectItem value="Standard audit">
                    Standard audit
                  </SelectItem>
                  <SelectItem value="Deep crawl">Deep crawl</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-3 rounded-lg border bg-muted/30 p-3">
              <div className="flex items-center justify-between gap-3">
                <Label htmlFor="includeCompetitors">
                  Competitor tracking
                </Label>
                <Switch
                  id="includeCompetitors"
                  checked={settings.includeCompetitors}
                  onCheckedChange={(checked) =>
                    updateField("includeCompetitors", checked)
                  }
                />
              </div>

              <div className="flex items-center justify-between gap-3">
                <Label htmlFor="includeLocalSeo">Local SEO scan</Label>
                <Switch
                  id="includeLocalSeo"
                  checked={settings.includeLocalSeo}
                  onCheckedChange={(checked) =>
                    updateField("includeLocalSeo", checked)
                  }
                />
              </div>

              <div className="flex items-center justify-between gap-3">
                <Label htmlFor="includeTechnicalAudit">
                  Technical audit
                </Label>
                <Switch
                  id="includeTechnicalAudit"
                  checked={settings.includeTechnicalAudit}
                  onCheckedChange={(checked) =>
                    updateField("includeTechnicalAudit", checked)
                  }
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="pageTypes">Page types to review</Label>
              <Input
                id="pageTypes"
                value={settings.pageTypes}
                onChange={(event) =>
                  updateField("pageTypes", event.target.value)
                }
                placeholder="e.g. Homepage, service pages, blog posts"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="notes">Notes</Label>
            <Textarea
              id="notes"
              value={settings.notes}
              onChange={(event) =>
                updateField("notes", event.target.value)
              }
              placeholder="Add any additional context, blockers, or opportunities to include in the analysis."
              rows={4}
            />
          </div>

          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2 text-sm text-success">
              {saved ? (
                <>
                  <CheckCircle2 className="h-4 w-4" />
                  Settings saved
                </>
              ) : (
                <span className="text-muted-foreground">
                  Your audit settings are stored locally in the browser.
                </span>
              )}
            </div>

            <Button
              type="submit"
              className="gradient-primary text-primary-foreground hover:opacity-90"
            >
              Save analysis settings
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
