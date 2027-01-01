
import { isSubheading, SUBHEADING } from "@/lib/blog/text";
import { createFileRoute } from "@tanstack/react-router";
import { AppLayout } from "@/components/layout/AppLayout";
import { InputForm } from "@/components/seo/InputForm";
import { CopyButton } from "@/components/seo/CopyButton";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import type {
  BlogInput,
  BlogArticle,
  KeywordRow,
  ContentCluster,
  LinkSuggestion,
  LocalSeoPack,
  ContentCalendarRow,
} from "@/lib/mock-seo";
import {
  generateBlog,
  generateKeywords,
  generateClusterAI,
  generateLinksForClusterAI,
  generateLocalSeoAI,
  generateCalendarAI,
} from "@/lib/api/example.functions";
import {
  useGenerator,
  useProfile,
  trackGeneration,
  findSaved,
} from "@/lib/seo-store";
import {
  Package,
  Download,
  FileDown,
  Copy,
  CheckCircle2,
} from "lucide-react";
import { toast } from "sonner";
import { useState } from "react";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { SavedResults } from "@/components/seo/SavedResults";
import { motion } from "framer-motion";

export const Route = createFileRoute("/pack")({
  head: () => ({
    meta: [
      { title: "AI-Generated SEO Blog Pack — RankForge AI" },
      {
        name: "description",
        content:
          "Download the complete AI-generated SEO Blog Pack as PDF or DOCX.",
      },
    ],
    links: [{ rel: "canonical", href: "/pack" }],
  }),
  component: PackPage,
});

interface Pack {
  input: BlogInput;
  article?: BlogArticle;
  keywords?: KeywordRow[];
  cluster?: ContentCluster;
  links?: LinkSuggestion[];
  local?: LocalSeoPack;
  calendar?: ContentCalendarRow[];
}

function PackPage() {
  const profile = useProfile();

  const {
    result: pack,
    loading,
    ready,
    generate,
  } = useGenerator<Pack>("pack");

  const [reuse, setReuse] = useState(true);

  const run = async (i: BlogInput) => {
    const reused: string[] = [];
    let counts = { blogs: 0, clusters: 0, localPacks: 0, keywords: 0 };

    try {
      const result = await generate(async () => {
        reused.length = 0;

        // "Use my existing content" never calls the AI: a part is either saved or left out.
        const part = async <T,>(label: string, saved: () => T | null, create: () => Promise<T>) => {
          if (!reuse) return create();
          const value = saved();
          if (value) reused.push(label);
          return value ?? undefined;
        };

        const article = await part("blog", () => findSaved<BlogArticle>("blog", i), () =>
          generateBlog({ data: i }),
        );
        const keywords = await part("keywords", () => findSaved<KeywordRow[]>("keywords", i), () =>
          generateKeywords({ data: i }),
        );
        const cluster = await part("content cluster", () => findSaved<ContentCluster>("clusters", i), () =>
          generateClusterAI({ data: i }),
        );
        const links = await part("internal links", () => findSaved<LinkSuggestion[]>("linking", i), () =>
          generateLinksForClusterAI({ data: { cluster: cluster! } }),
        );

        const locationParts = (i.location || "")
          .split(",")
          .map((part) => part.trim())
          .filter(Boolean);

        const city =
          profile.city || locationParts[0] || "Not specified";

        const state =
          profile.state ||
          (locationParts.length >= 3
            ? locationParts[1]
            : "Not specified");

        const country =
          profile.country ||
          (locationParts.length >= 3
            ? locationParts.slice(2).join(", ")
            : locationParts.length === 2
              ? locationParts[1]
              : "Not specified");

        const localInput = {
          city,
          state,
          country,
          service: i.product || profile.product || "Not specified",
          businessName: i.businessName || profile.businessName,
        };
        const local = await part("local SEO", () => findSaved<LocalSeoPack>("local", localInput), () =>
          generateLocalSeoAI({ data: localInput }),
        );

        const calendar = await part(
          "calendar",
          () => findSaved<ContentCalendarRow[]>("strategy", i),
          () => generateCalendarAI({ data: i }),
        );

        if (reuse && reused.length === 0) {
          throw new Error(
            "No saved content matches this topic and business. Generate it on the other pages first, or choose Create everything new.",
          );
        }

        // The Dashboard counts only what was newly generated.
        if (!reuse) {
          counts = { blogs: 1, clusters: 1, localPacks: 1, keywords: keywords!.length };
        }

        return {
          input: i,
          article,
          keywords,
          cluster,
          links,
          local,
          calendar,
        };
      }, i, () => ({ type: "Blog Pack", title: `Complete SEO Pack: ${i.topic}`, counts }));

      if (result) {
        trackGeneration("Blog Pack", `Complete SEO Pack: ${i.topic}`, counts);

        toast.success("Complete SEO Blog Pack generated successfully!", {
          ...(reuse && { description: `Included your saved ${reused.join(", ")}.` }),
        });
      }
    } catch (error) {
      console.error("SEO Blog Pack generation failed:", error);

      toast.error(
        error instanceof Error
          ? error.message
          : "Failed to generate the SEO Blog Pack. Please try again."
      );
    }
  };

  const buildText = (p: Pack) => {
    return [
      `# SEO BLOG PACK\n## ${p.input.businessName} — ${p.input.topic}`,
      p.article &&
        `=== BLOG OUTLINE ===
H1: ${p.article.h1}
Target length: ${p.article.wordCount} words

${p.article.sections
  .map(
    (s) =>
      `## ${s.h2}\n${s.h3.map((h) => `  - ${h}`).join("\n")}`
  )
  .join("\n\n")}

FAQs:
${p.article.faqs.map((f) => `- ${f}`).join("\n")}

CTA: ${p.article.cta}`,
      p.article &&
        `=== FULL ARTICLE ===
${p.article.intro}

${p.article.body
  .map(
    (b) =>
      `## ${b.heading}\n${b.paragraphs.join("\n\n")}`
  )
  .join("\n\n")}

## FAQs
${p.article.faqAnswers
  .map((f) => `Q: ${f.q}\nA: ${f.a}`)
  .join("\n\n")}

## Conclusion
${p.article.conclusion}`,
      p.keywords &&
        `=== KEYWORDS ===
${p.keywords
  .map(
    (k) =>
      `[${k.type}] ${k.keyword} — ${k.intent} (vol ${k.volume}, KD ${k.difficulty})\n  Reason: ${k.reason}`
  )
  .join("\n")}`,
      p.cluster &&
        `=== CONTENT CLUSTER ===
Pillar: ${p.cluster.pillar.title}
${p.cluster.pillar.description}

Supporting:
${p.cluster.supporting
  .map(
    (s, index) =>
      `${index + 1}. ${s.title} — kw: ${s.keyword} (${s.intent})`
  )
  .join("\n")}`,
      p.links &&
        `=== INTERNAL LINKING ===
${p.links
  .map(
    (l) =>
      `${l.source} → ${l.target} [anchor: ${l.anchor}]\n  Reason: ${l.reason}`
  )
  .join("\n")}`,
      p.local &&
        `=== LOCAL SEO ===
${p.local.title}

${p.local.landingCopy}

Meta: ${p.local.metaDescription}

Local FAQs:
${p.local.faqs
  .map((f) => `Q: ${f.q}\nA: ${f.a}`)
  .join("\n\n")}`,
      p.calendar &&
        `=== 30-DAY CONTENT CALENDAR ===
${p.calendar
  .map(
    (r) =>
      `Day ${r.day} (${r.date}) [${r.priority}] — ${r.topic} :: ${r.keyword} (${r.intent})`
  )
  .join("\n")}`,
    ]
      .filter(Boolean)
      .join("\n\n");
  };

  const buildHtml = (p: Pack) => {
    const escape = (s: string) =>
      s.replace(/[&<>"]/g, (c) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
        })[c]!
      );

    let number = 0;

    return `<!doctype html>
<html>
<head>
<meta charset="utf-8">
<title>SEO Blog Pack — ${escape(p.input.topic)}</title>
<style>
body { font-family: Arial, sans-serif; max-width: 800px; margin: 40px auto; padding: 0 24px; color: #1a1a2e; line-height: 1.6; }
h1 { color: #4f46e5; }
h2 { border-bottom: 2px solid #eee; padding-bottom: 6px; margin-top: 32px; }
h3 { color: #4f46e5; }
table { width: 100%; border-collapse: collapse; font-size: 14px; }
th, td { padding: 8px; border: 1px solid #ddd; text-align: left; }
th { background: #f4f4ff; }
.badge { display: inline-block; background: #eef; padding: 2px 8px; border-radius: 4px; font-size: 12px; }
.cta { background: #4f46e5; color: white; padding: 16px; border-radius: 8px; }
</style>
</head>
<body>
<h1>SEO Blog Pack</h1>
<p><strong>${escape(p.input.businessName)}</strong> · ${escape(p.input.industry)} · ${escape(p.input.location)}</p>

${p.article ? `<h2>${++number}. Blog Outline</h2>
<h3>${escape(p.article.h1)}</h3>
<p>Target: ${p.article.wordCount} words</p>
${p.article.sections.map((s) => `<h4>${escape(s.h2)}</h4><ul>${s.h3.map((h) => `<li>${escape(h)}</li>`).join("")}</ul>`).join("")}
<h4>FAQs</h4>
<ul>${p.article.faqs.map((f) => `<li>${escape(f)}</li>`).join("")}</ul>
<div class="cta">${escape(p.article.cta)}</div>` : ""}
${p.article ? `<h2>${++number}. Full Blog Article</h2>
<h3>${escape(p.article.h1)}</h3>
<p>${escape(p.article.intro)}</p>
${p.article.body.map((b) => `<h3>${escape(b.heading)}</h3>${b.paragraphs.map((pg) => isSubheading(pg) ? `<h4>${escape(pg.slice(SUBHEADING.length))}</h4>` : `<p>${escape(pg)}</p>`).join("")}`).join("")}
<h3>FAQs</h3>
${p.article.faqAnswers.map((f) => `<p><strong>${escape(f.q)}</strong><br>${escape(f.a)}</p>`).join("")}
<h3>Conclusion</h3>
<p>${escape(p.article.conclusion)}</p>` : ""}
${p.keywords ? `<h2>${++number}. Keyword Intent Mapping</h2>
<table><tr><th>Keyword</th><th>Type</th><th>Intent</th><th>Volume</th><th>KD</th></tr>
${p.keywords.map((k) => `<tr><td>${escape(k.keyword)}</td><td>${escape(k.type)}</td><td>${escape(k.intent)}</td><td>${k.volume}</td><td>${k.difficulty}</td></tr>`).join("")}
</table>` : ""}
${p.cluster ? `<h2>${++number}. Content Cluster</h2>
<p><span class="badge">Pillar</span> <strong>${escape(p.cluster.pillar.title)}</strong></p>
<p>${escape(p.cluster.pillar.description)}</p>
<ol>${p.cluster.supporting.map((s) => `<li><strong>${escape(s.title)}</strong> — <code>${escape(s.keyword)}</code> (${escape(s.intent)})</li>`).join("")}</ol>` : ""}
${p.links ? `<h2>${++number}. Internal Linking</h2>
<table><tr><th>Source</th><th>Target</th><th>Anchor</th></tr>
${p.links.map((l) => `<tr><td>${escape(l.source)}</td><td>${escape(l.target)}</td><td>${escape(l.anchor)}</td></tr>`).join("")}
</table>` : ""}
${p.local ? `<h2>${++number}. Local SEO Version</h2>
<h3>${escape(p.local.title)}</h3>
<p>${escape(p.local.landingCopy)}</p>
<p><strong>Meta:</strong> ${escape(p.local.metaDescription)}</p>
${p.local.faqs.map((f) => `<p><strong>${escape(f.q)}</strong><br>${escape(f.a)}</p>`).join("")}` : ""}
${p.calendar ? `<h2>${++number}. 30-Day Content Calendar</h2>
<table><tr><th>Day</th><th>Date</th><th>Topic</th><th>Keyword</th><th>Intent</th><th>Priority</th></tr>
${p.calendar.map((r) => `<tr><td>${r.day}</td><td>${escape(r.date)}</td><td>${escape(r.topic)}</td><td>${escape(r.keyword)}</td><td>${escape(r.intent)}</td><td>${escape(r.priority)}</td></tr>`).join("")}
</table>` : ""}
</body>
</html>`;
  };

  const download = (
    name: string,
    content: string,
    mime: string
  ) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");

    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();

    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast.success(`Downloaded ${name}`);
  };

  const downloadPdf = (p: Pack) => {
    const w = window.open("", "_blank");

    if (!w) {
      toast.error("Pop-up blocked. Allow pop-ups to print to PDF.");
      return;
    }

    w.document.write(
      buildHtml(p) +
        `<script>setTimeout(()=>window.print(),300)</script>`
    );
    w.document.close();

    toast.success("Opening print dialog — choose 'Save as PDF'.");
  };

  const sections = [
    pack?.article && "SEO Blog Outline",
    pack?.article && "Full Blog Content",
    pack?.keywords && "Keyword Intent Mapping",
    pack?.cluster && "Content Cluster Plan",
    pack?.links && "Internal Linking Recommendations",
    pack?.local && "Local SEO Version",
    pack?.calendar && "Monthly Content Calendar",
  ].filter((s): s is string => Boolean(s));

  // Preview headings are numbered by what the pack actually contains.
  let previewNumber = 0;
  const numbered = (title: string) => `${++previewNumber}. ${title}`;

  return (
    <AppLayout
      title="SEO Blog Pack"
      subtitle="Complete AI-generated deliverable — export in one click"
    >
      <div className="grid gap-6 lg:grid-cols-[380px,1fr]">
        <InputForm
          onGenerate={run}
          loading={loading}
          cta="Generate Full Blog Pack"
          extra={
            <RadioGroup
              value={reuse ? "existing" : "new"}
              onValueChange={(value) => setReuse(value === "existing")}
              disabled={loading}
              aria-label="Blog Pack content source"
            >
              {[
                ["existing", "Use my existing content", "Includes only what you have already generated for this topic and business."],
                ["new", "Create everything new", "Writes every section from scratch."],
              ].map(([value, label, hint]) => (
                <div key={value} className="flex items-start gap-2">
                  <RadioGroupItem value={value!} id={`pack-${value}`} className="mt-0.5" />
                  <Label htmlFor={`pack-${value}`} className="space-y-1">
                    <span className="block">{label}</span>
                    <span className="block text-xs font-normal text-muted-foreground">{hint}</span>
                  </Label>
                </div>
              ))}
            </RadioGroup>
          }
        />

        <div className="space-y-6">
          {ready && !pack && !loading && (
            <Card className="shadow-card">
              <CardContent className="flex flex-col items-center justify-center py-16 text-center text-muted-foreground">
                <Package className="mb-3 h-10 w-10 opacity-40" />
                <p className="text-sm">
                  Generate to assemble the complete SEO Blog Pack.
                </p>
              </CardContent>
            </Card>
          )}

          {(!ready || loading) && (
            <Card className="shadow-card">
              <CardContent className="space-y-3 p-6">
                <p className="text-sm font-medium">
                  {loading ? "Assembling your Blog Pack…" : "Loading saved Blog Pack…"}
                </p>
                {[
                  "Blog Article",
                  "Keywords",
                  "Content Cluster",
                  "Internal Linking",
                  "Local SEO",
                  "Content Calendar",
                ].map((s, i) => (
                  <motion.div
                    key={s}
                    initial={{ opacity: 0, x: -8 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.12 }}
                    className="flex items-center gap-2 text-sm text-muted-foreground"
                  >
                    <div className="h-1.5 w-1.5 animate-pulse rounded-full bg-primary" />
                    {loading ? `Generating ${s}…` : `Loading ${s}…`}
                  </motion.div>
                ))}
              </CardContent>
            </Card>
          )}

          {ready && pack && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-6"
            >
              <Card className="overflow-hidden shadow-elegant">
                <div className="gradient-primary p-6 text-primary-foreground">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <Badge className="mb-2 border-0 bg-white/15 text-primary-foreground">
                        Deliverable
                      </Badge>
                      <h2 className="text-2xl font-semibold">
                        Complete SEO Blog Pack
                      </h2>
                      <p className="mt-1 text-sm text-primary-foreground/85">
                        {pack.input.topic} · {pack.input.businessName}
                      </p>
                    </div>
                    <Package className="h-10 w-10 opacity-80" />
                  </div>
                </div>

                <CardContent className="space-y-4 p-6">
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                    {pack.article && <Stat label="Outline sections" value={pack.article.sections.length} />}
                    {pack.article && <Stat label="Article words" value={pack.article.wordCount} />}
                    {pack.keywords && <Stat label="Keywords" value={pack.keywords.length} />}
                    {pack.cluster && <Stat label="Cluster articles" value={pack.cluster.supporting.length + 1} />}
                    {pack.links && <Stat label="Internal links" value={pack.links.length} />}
                    {pack.calendar && <Stat label="Calendar days" value={pack.calendar.length} />}
                  </div>

                  <Separator />

                  <div>
                    <p className="mb-2 text-sm font-medium">Included sections</p>
                    <ul className="grid gap-1.5 sm:grid-cols-2">
                      {sections.map((s) => (
                        <li key={s} className="flex items-center gap-2 text-sm">
                          <CheckCircle2 className="h-4 w-4 text-success" />
                          {s}
                        </li>
                      ))}
                    </ul>
                  </div>

                  <Separator />

                  <div className="flex flex-wrap gap-2">
                    <Button
                      onClick={() => downloadPdf(pack)}
                      className="gap-2 gradient-primary text-primary-foreground hover:opacity-90"
                    >
                      <FileDown className="h-4 w-4" />
                      Download PDF
                    </Button>

                    <Button
                      variant="outline"
                      onClick={() =>
                        download(
                          `seo-blog-pack-${pack.input.topic.toLowerCase().replace(/\s+/g, "-")}.doc`,
                          buildHtml(pack),
                          "application/msword"
                        )
                      }
                      className="gap-2"
                    >
                      <Download className="h-4 w-4" />
                      Download DOCX
                    </Button>

                    <Button
                      variant="outline"
                      onClick={() =>
                        download("seo-blog-pack.html", buildHtml(pack), "text/html")
                      }
                      className="gap-2"
                    >
                      <Download className="h-4 w-4" />
                      Download HTML
                    </Button>

                    <CopyButton text={buildText(pack)} label="Copy all to clipboard" />

                    <Button
                      variant="ghost"
                      className="gap-2"
                      onClick={async () => {
                        try {
                          await navigator.clipboard.writeText(buildText(pack));
                          toast.success("Plain-text pack copied");
                        } catch {
                          toast.error("Could not copy. Check clipboard permissions.");
                        }
                      }}
                    >
                      <Copy className="h-4 w-4" />
                      Copy as plain text
                    </Button>
                  </div>
                </CardContent>
              </Card>

              <Card className="shadow-card">
                <CardHeader>
                  <CardTitle className="text-base">Live Preview</CardTitle>
                  <CardDescription>
                    Quick scroll-through of the rendered pack.
                  </CardDescription>
                </CardHeader>

                <CardContent>
                  <div className="max-h-[500px] space-y-6 overflow-y-auto rounded-lg border bg-muted/30 p-5">
                    {pack.article && (
                      <Section title={numbered("SEO Blog Outline")}>
                        <h4 className="font-semibold">{pack.article.h1}</h4>
                        <ul className="mt-2 ml-5 list-disc text-sm text-muted-foreground">
                          {pack.article.sections.map((s, i) => (
                            <li key={i}>{s.h2}</li>
                          ))}
                        </ul>
                      </Section>
                    )}

                    {pack.article && (
                      <Section title={numbered("Full Article (excerpt)")}>
                        <p className="text-sm text-muted-foreground">
                          {pack.article.intro.slice(0, 280)}…
                        </p>
                      </Section>
                    )}

                    {pack.keywords && (
                      <Section title={numbered("Keywords")}>
                        <p className="text-sm text-muted-foreground">
                          {pack.keywords.slice(0, 4).map((k) => k.keyword).join(" · ")} …
                        </p>
                      </Section>
                    )}

                    {pack.cluster && (
                      <Section title={numbered("Cluster")}>
                        <p className="text-sm text-muted-foreground">
                          {pack.cluster.pillar.title} + {pack.cluster.supporting.length} supporting articles
                        </p>
                      </Section>
                    )}

                    {pack.links && (
                      <Section title={numbered("Internal Linking")}>
                        <p className="text-sm text-muted-foreground">
                          {pack.links.length} link suggestions across the cluster
                        </p>
                      </Section>
                    )}

                    {pack.local && (
                      <Section title={numbered("Local SEO")}>
                        <p className="text-sm font-medium">{pack.local.title}</p>
                      </Section>
                    )}

                    {pack.calendar && (
                      <Section title={numbered("30-Day Calendar")}>
                        <p className="text-sm text-muted-foreground">
                          {pack.calendar.length} planned posts across the month
                        </p>
                      </Section>
                    )}
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          )}
        </div>
      </div>
      <SavedResults
        generator="pack"
        onDownload={(value) => {
          const saved = value as Pack;
          download(
            `seo-blog-pack-${saved.input.topic.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.html`,
            buildHtml(saved),
            "text/html",
          );
        }}
      />
    </AppLayout>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-lg border bg-card p-3">
      <p className="text-[10px] uppercase tracking-wide text-muted-foreground">
        {label}
      </p>
      <p className="text-xl font-semibold tabular-nums">{value}</p>
    </div>
  );
}

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <p className="mb-1 text-xs font-medium uppercase tracking-wide text-primary">
        {title}
      </p>
      {children}
    </div>
  );
}
