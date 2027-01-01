import { Download, FileText, Trash2 } from "lucide-react";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type {
  ContentCalendarRow,
  ContentCluster,
  KeywordRow,
  LinkSuggestion,
  LocalSeoPack,
} from "@/lib/mock-seo";
import { deleteResult, openResult, useResultHistory, type SavedResult } from "@/lib/seo-store";

type Name = Parameters<typeof useResultHistory>[0];

const HEADINGS: Record<Name, string> = {
  keywords: "Keyword Maps",
  clusters: "Content Clusters",
  linking: "Linking Plans",
  local: "Local SEO Packs",
  strategy: "Content Calendars",
  pack: "Blog Packs",
};

function titleOf(name: Name, item: SavedResult) {
  const brief = (item.brief ?? (item.value as { input?: object }).input ?? {}) as { topic?: string };

  if (name === "clusters") return (item.value as ContentCluster).pillar.title;
  if (name === "local") return (item.value as LocalSeoPack).title;
  return brief.topic || item.title || `Earlier ${HEADINGS[name].toLowerCase().replace(/s$/, "")}`;
}

// Quotes each cell, and stops spreadsheets from running it as a formula.
const csv = (rows: (string | number)[][]) =>
  rows
    .map((row) =>
      row
        .map((cell) => `"${String(cell).replace(/^[=+\-@]/, "'$&").replace(/"/g, '""')}"`)
        .join(","),
    )
    .join("\r\n");

function toFile(name: Name, value: unknown): [string, string, string] {
  switch (name) {
    case "keywords":
      return [
        csv([
          ["Keyword", "Type", "Intent", "Volume", "Difficulty", "Reason"],
          ...(value as KeywordRow[]).map((k) => [k.keyword, k.type, k.intent, k.volume, k.difficulty, k.reason]),
        ]),
        "csv",
        "text/csv",
      ];
    case "strategy":
      return [
        csv([
          ["Day", "Date", "Topic", "Keyword", "Intent", "Priority"],
          ...(value as ContentCalendarRow[]).map((r) => [r.day, r.date, r.topic, r.keyword, r.intent, r.priority]),
        ]),
        "csv",
        "text/csv",
      ];
    case "clusters": {
      const c = value as ContentCluster;
      const supporting = c.supporting.map((s, i) => `${i + 1}. ${s.title} (${s.keyword}, ${s.intent})`);
      return [`# ${c.pillar.title}\n\n${c.pillar.description}\n\n## Supporting articles\n\n${supporting.join("\n")}`, "md", "text/markdown"];
    }
    case "linking": {
      const links = (value as LinkSuggestion[]).map(
        (l) => `- ${l.source} → ${l.target} [${l.anchor}]\n  ${l.reason}`,
      );
      return [`# Internal Linking Plan\n\n${links.join("\n")}`, "md", "text/markdown"];
    }
    default: {
      const p = value as LocalSeoPack;
      const faqs = p.faqs.map((f) => `**${f.q}**\n${f.a}`).join("\n\n");
      return [`# ${p.title}\n\n${p.landingCopy}\n\nMeta: ${p.metaDescription}\n\n## FAQs\n\n${faqs}`, "md", "text/markdown"];
    }
  }
}

function downloadFile(name: Name, title: string, value: unknown) {
  const [content, extension, type] = toFile(name, value);
  // The byte order mark lets Excel read non-English text in CSV files.
  const url = URL.createObjectURL(new Blob([extension === "csv" ? "\ufeff" : "", content], { type }));
  const link = document.createElement("a");
  link.href = url;
  link.download = `${title.replace(/[^\p{L}\p{M}\p{N}]+/gu, "-") || name}.${extension}`;
  link.click();
  URL.revokeObjectURL(url);
}

interface Props {
  generator: Name;
  onDownload?: (value: unknown) => void;
}

export function SavedResults({ generator, onDownload }: Props) {
  const items = useResultHistory(generator);
  const heading = HEADINGS[generator];

  return (
    <Card className="mt-6 shadow-card">
      <CardHeader>
        <CardTitle className="text-base">Your Previously Made {heading}</CardTitle>
        <CardDescription>Saved in this browser. Select one to open it.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-2">
        {items.length === 0 && (
          <p className="text-sm text-muted-foreground">{heading} you generate will appear here.</p>
        )}
        {items.map((item) => {
          const title = titleOf(generator, item);

          return (
            <div key={item.id} className="flex items-center gap-3 rounded-lg border p-3">
              <button
                type="button"
                onClick={() => {
                  openResult(generator, item.value);
                  document.querySelector("main")?.scrollIntoView({ behavior: "smooth" });
                }}
                className="flex min-w-0 flex-1 items-center gap-3 text-left"
              >
                <FileText className="h-8 w-8 shrink-0 text-primary" />
                <span className="min-w-0">
                  <span className="block truncate text-sm font-medium">{title}</span>
                  <span className="block text-xs text-muted-foreground">
                    {item.date ? new Date(item.date).toLocaleDateString() : "Saved earlier"}
                  </span>
                </span>
              </button>
              <Button
                variant="outline"
                size="sm"
                className="gap-2"
                aria-label={`Download ${title}`}
                onClick={() =>
                  onDownload ? onDownload(item.value) : downloadFile(generator, title, item.value)
                }
              >
                <Download className="h-4 w-4" />
                <span className="hidden sm:inline">Download</span>
              </Button>
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button variant="outline" size="sm" aria-label={`Delete ${title}`}>
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Delete this item?</AlertDialogTitle>
                    <AlertDialogDescription>
                      “{title}” will be permanently deleted. This cannot be undone.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction onClick={() => deleteResult(generator, item.id)}>
                      Delete
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}
