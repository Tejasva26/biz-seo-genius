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
import type { BlogArticle } from "@/lib/mock-seo";
import { deleteBlog, useBlogHistory } from "@/lib/seo-store";

function download(article: BlogArticle) {
  const text = [
    `# ${article.h1}`,
    article.intro,
    ...article.body.flatMap((section) => [`## ${section.heading}`, ...section.paragraphs]),
    "## FAQs",
    ...article.faqAnswers.map((faq) => `**${faq.q}**\n${faq.a}`),
    "## Conclusion",
    article.conclusion,
    article.cta,
  ].join("\n\n");

  const url = URL.createObjectURL(new Blob([text], { type: "text/markdown" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = `${article.slug.replace(/[^a-z0-9-]+/gi, "-") || "blog"}.md`;
  link.click();
  URL.revokeObjectURL(url);
}

interface Props {
  onOpen: (article: BlogArticle) => void;
  onDelete: (article: BlogArticle) => void;
}

export function BlogHistory({ onOpen, onDelete }: Props) {
  const blogs = useBlogHistory();

  return (
    <Card className="mt-6 shadow-card">
      <CardHeader>
        <CardTitle className="text-base">Your Previously Made Blogs</CardTitle>
        <CardDescription>Saved in this browser. Select a blog to open it.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-2">
        {blogs.length === 0 && (
          <p className="text-sm text-muted-foreground">Blogs you generate will appear here.</p>
        )}
        {blogs.map(({ id, date, article }) => (
          <div key={id} className="flex items-center gap-3 rounded-lg border p-3">
            <button
              type="button"
              onClick={() => onOpen(article)}
              className="flex min-w-0 flex-1 items-center gap-3 text-left"
            >
              <FileText className="h-8 w-8 shrink-0 text-primary" />
              <span className="min-w-0">
                <span className="block truncate text-sm font-medium">{article.h1}</span>
                <span className="block text-xs text-muted-foreground">
                  {article.wordCount} words
                  {date && ` · ${new Date(date).toLocaleDateString()}`}
                </span>
              </span>
            </button>
            <Button
              variant="outline"
              size="sm"
              className="gap-2"
              aria-label={`Download ${article.h1}`}
              onClick={() => download(article)}
            >
              <Download className="h-4 w-4" />
              <span className="hidden sm:inline">Download</span>
            </Button>
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="outline" size="sm" aria-label={`Delete ${article.h1}`}>
                  <Trash2 className="h-4 w-4 text-destructive" />
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Delete this blog?</AlertDialogTitle>
                  <AlertDialogDescription>
                    “{article.h1}” will be permanently deleted. This cannot be undone.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction
                    onClick={() => {
                      deleteBlog(id);
                      onDelete(article);
                    }}
                  >
                    Delete
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
