
import { useState } from "react";
import { Link } from "@tanstack/react-router";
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
import { Sparkles } from "lucide-react";
import type { BlogInput } from "@/lib/mock-seo";
import { useProfile, joinLocation, useTopic, setTopic } from "@/lib/seo-store";
import { LIMITS, missingFieldsMessage } from "@/lib/validation";
import { MAX_WORDS, MIN_WORDS } from "@/lib/word-count";

interface Props {
  onGenerate: (input: BlogInput) => Promise<void> | void;
  loading?: boolean;
  cta?: string;
  fields?: (keyof BlogInput)[];
  includeWebsiteUrl?: boolean;
  askWordCount?: boolean;
  extra?: React.ReactNode;
}

type TextKey = Exclude<keyof BlogInput, "wordCount">;

const labels: Record<TextKey, string> = {
  businessName: "Business Name",
  industry: "Industry",
  product: "Product / Service",
  audience: "Target Audience",
  location: "Target Location",
  topic: "Blog Topic",
};

const placeholders: Record<TextKey, string> = {
  businessName: "e.g. Bright Solutions",
  industry: "e.g. Digital Marketing Agency",
  product: "e.g. SEO and Content Marketing",
  audience: "e.g. Small business owners",
  location: "e.g. Delhi NCR, India",
  topic: "e.g. Local SEO",
};

export function InputForm({
  onGenerate,
  loading,
  cta = "Generate",
  fields,
  includeWebsiteUrl = false,
  askWordCount = false,
  extra,
}: Props) {
  const profile = useProfile();
  const topic = useTopic();
  const [error, setError] = useState("");
  const [words, setWords] = useState("");
  const [wordsError, setWordsError] = useState("");

  // Business details come straight from the saved profile and are read-only here.
  const data: Record<TextKey, string> = {
    businessName: profile.businessName,
    industry: profile.industry,
    product: profile.product,
    audience: profile.audience,
    location: joinLocation(profile),
    topic,
  };

  const keys = (fields ?? Object.keys(labels)) as TextKey[];

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();

    // The word count is checked first, whatever else is missing.
    if (askWordCount && !words.trim()) {
      setError("");
      setWordsError("Enter the word count first");
      return;
    }

    // Checked on its own, so it shows even when other fields are missing too.
    let countError = "";
    if (askWordCount) {
      const count = Number(words);
      if (!words.trim()) {
        countError = "Enter the word count first";
      } else if (!Number.isInteger(count) || count < MIN_WORDS || count > MAX_WORDS) {
        countError = `Enter a number of words from ${MIN_WORDS} to ${MAX_WORDS}.`;
      }
    }
    setWordsError(countError);

    const message = missingFieldsMessage(
      (Object.keys(labels) as TextKey[]).map((key) => [labels[key], data[key]]),
    );
    setError(message);
    if (message || countError) return;

    const wordCount = Number(words);

    await onGenerate({
      ...data,
      topic: topic.trim(),
      ...(askWordCount && { wordCount }),
    });
  };

  return (
    <Card className="shadow-card">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <Sparkles className="h-4 w-4 text-primary" />
          Content Brief
        </CardTitle>
        <CardDescription>
          Business details come from your{" "}
          <Link to="/profile" className="text-primary underline">
            Business Profile
          </Link>
          .
        </CardDescription>
      </CardHeader>

      <CardContent>
        <form noValidate onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
          {keys.map((key) => (
            <div key={key} className="space-y-1.5">
              <Label htmlFor={key}>{labels[key]}</Label>

              <Input
                id={key}
                value={data[key]}
                autoComplete="off"
                readOnly={key !== "topic"}
                aria-invalid={Boolean(error) && !data[key].trim()}
                maxLength={
                  ["product", "audience", "topic"].includes(key)
                    ? LIMITS.medium
                    : LIMITS.short
                }
                onChange={(event) => {
                  setError("");
                  if (key === "topic") setTopic(event.target.value);
                }}
                placeholder={placeholders[key]}
              />
            </div>
          ))}

          {includeWebsiteUrl && (
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="website">Website URL</Label>
              <Input
                id="website"
                type="url"
                value={profile.website}
                readOnly
                placeholder="e.g. https://example.com"
              />
            </div>
          )}

          {askWordCount && (
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="word-count">How many words should the blog be?</Label>
              <Input
                id="word-count"
                type="number"
                inputMode="numeric"
                min={MIN_WORDS}
                max={MAX_WORDS}
                value={words}
                onChange={(event) => {
                  setWords(event.target.value);
                  setWordsError("");
                }}
                placeholder="e.g. 1000"
                aria-invalid={Boolean(wordsError)}
              />
              {wordsError && (
                <p role="alert" className="text-sm text-destructive">
                  {wordsError}
                </p>
              )}
            </div>
          )}

          {error && (
            <p role="alert" className="text-sm text-destructive sm:col-span-2">
              {error}
            </p>
          )}

          {extra && <div className="sm:col-span-2">{extra}</div>}

          <div className="sm:col-span-2">
            <Button
              type="submit"
              disabled={loading}
              className="w-full gradient-primary text-primary-foreground hover:opacity-90"
            >
              {loading ? "Generating..." : cta}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
