"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  AlertCircle,
  Clock,
  ExternalLink,
  Lock,
  Pencil,
  Plus,
  Send,
  Trash2,
} from "lucide-react";
import type { ProjectVerificationStatus } from "@prisma/client";
import {
  deletePortfolioProjectAction,
  savePortfolioProjectAction,
  submitProjectForVerificationAction,
} from "@/app/actions/freelancer";
import { VerifiedProjectBadge } from "@/components/platform-badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export interface FreelancerProjectDto {
  id: string;
  title: string;
  problem: string;
  solution: string;
  outcome: string;
  liveUrl: string | null;
  thumbnailUrl: string | null;
  proofUrl: string | null;
  verificationStatus: ProjectVerificationStatus;
  rejectionReason: string | null;
}

export function PortfolioManager({
  projects,
}: {
  projects: FreelancerProjectDto[];
}) {
  const router = useRouter();
  const [isPending, startTransition] = React.useTransition();

  const [showForm, setShowForm] = React.useState(projects.length === 0);
  const [editingId, setEditingId] = React.useState<string | null>(null);
  const [title, setTitle] = React.useState("");
  const [problem, setProblem] = React.useState("");
  const [solution, setSolution] = React.useState("");
  const [outcome, setOutcome] = React.useState("");
  const [liveUrl, setLiveUrl] = React.useState("");
  const [thumbnailUrl, setThumbnailUrl] = React.useState("");
  const [proofUrl, setProofUrl] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);

  const resetForm = () => {
    setEditingId(null);
    setTitle("");
    setProblem("");
    setSolution("");
    setOutcome("");
    setLiveUrl("");
    setThumbnailUrl("");
    setProofUrl("");
    setError(null);
    setShowForm(false);
  };

  const openEdit = (p: FreelancerProjectDto) => {
    setEditingId(p.id);
    setTitle(p.title);
    setProblem(p.problem);
    setSolution(p.solution);
    setOutcome(p.outcome);
    setLiveUrl(p.liveUrl || "");
    setThumbnailUrl(p.thumbnailUrl || "");
    setProofUrl(p.proofUrl || "");
    setError(null);
    setShowForm(true);
  };

  const handleSave = (submitForVerification: boolean) => {
    setError(null);
    startTransition(async () => {
      const res = await savePortfolioProjectAction({
        projectId: editingId ?? undefined,
        title,
        problem,
        solution,
        outcome,
        liveUrl,
        thumbnailUrl,
        proofUrl,
        submitForVerification,
      });

      if (!res.ok) {
        setError(res.error);
        toast.error(res.error);
        return;
      }

      toast.success(res.message);
      resetForm();
      router.refresh();
    });
  };

  const handleSubmitExistingForVerification = (projectId: string) => {
    startTransition(async () => {
      const res = await submitProjectForVerificationAction(projectId);
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      toast.success(res.message);
      router.refresh();
    });
  };

  const handleDelete = (projectId: string) => {
    startTransition(async () => {
      const res = await deletePortfolioProjectAction(projectId);
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      toast.success(res.message);
      router.refresh();
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-foreground">
            Portfolio Case Studies ({projects.length})
          </h2>
          <p className="text-xs text-muted-foreground">
            Attach a private proof link (Loom walkthrough, GitHub repo, or Figma file) to earn a{" "}
            <strong className="text-foreground">Verified Project</strong> badge. Proof links are strictly admin-only.
          </p>
        </div>

        {!showForm && (
          <Button
            type="button"
            size="sm"
            onClick={() => {
              resetForm();
              setShowForm(true);
            }}
            className="gap-1.5"
          >
            <Plus className="size-4" />
            <span>Add Project</span>
          </Button>
        )}
      </div>

      {showForm && (
        <Card className="border-foreground/20 shadow-xs">
          <CardHeader className="border-b border-border/60 pb-4">
            <CardTitle className="text-base font-semibold">
              {editingId ? "Edit Case Study" : "New Portfolio Case Study"}
            </CardTitle>
            <CardDescription>
              Structure your project around the business problem, technical/design solution, and measurable outcome.
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-4 pt-5">
            {error && (
              <div className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive">
                {error}
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="proj-title">Project Title</Label>
              <Input
                id="proj-title"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="LedgerFlow — Real-Time Treasury & Reconciliation Engine"
              />
            </div>

            <div className="grid gap-4 md:grid-cols-3">
              <div className="space-y-1.5">
                <Label htmlFor="proj-problem">Client Problem</Label>
                <Textarea
                  id="proj-problem"
                  rows={4}
                  required
                  value={problem}
                  onChange={(e) => setProblem(e.target.value)}
                  placeholder="What bottleneck, metric, or risk was the client facing?"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="proj-solution">Your Solution</Label>
                <Textarea
                  id="proj-solution"
                  rows={4}
                  required
                  value={solution}
                  onChange={(e) => setSolution(e.target.value)}
                  placeholder="What architecture, design system, or workflow did you ship?"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="proj-outcome">Measurable Outcome</Label>
                <Textarea
                  id="proj-outcome"
                  rows={4}
                  required
                  value={outcome}
                  onChange={(e) => setOutcome(e.target.value)}
                  placeholder="Quantify conversion lift, cost savings, latency reduction, etc."
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="proj-live">Public Live URL (optional)</Label>
                <Input
                  id="proj-live"
                  type="url"
                  value={liveUrl}
                  onChange={(e) => setLiveUrl(e.target.value)}
                  placeholder="https://product.example.com"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="proj-thumb">Thumbnail Image URL (optional)</Label>
                <Input
                  id="proj-thumb"
                  type="url"
                  value={thumbnailUrl}
                  onChange={(e) => setThumbnailUrl(e.target.value)}
                  placeholder="https://images.unsplash.com/..."
                />
              </div>
            </div>

            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-4 space-y-2">
              <Label
                htmlFor="proj-proof"
                className="flex items-center gap-1.5 text-xs font-semibold text-foreground"
              >
                <Lock className="size-3.5 text-emerald-600 dark:text-emerald-400" />
                <span>
                  Private Admin Proof URL (Confidential — Never shown on public profile)
                </span>
              </Label>
              <Input
                id="proj-proof"
                type="url"
                value={proofUrl}
                onChange={(e) => setProofUrl(e.target.value)}
                placeholder="https://www.loom.com/share/... or GitHub repo / Figma source link"
              />
              <p className="text-[11px] text-muted-foreground">
                Share a Loom code/design walkthrough, private repo link, or Figma file so Vetted admins can verify authenticity.
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={resetForm}
                disabled={isPending}
              >
                Cancel
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isPending}
                onClick={() => handleSave(false)}
              >
                Save Draft / Self-Reported
              </Button>
              <Button
                type="button"
                size="sm"
                disabled={isPending}
                onClick={() => handleSave(true)}
                className="gap-1.5"
              >
                <Send className="size-3.5" />
                <span>Save & Submit for Verification</span>
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Existing Projects List */}
      <div className="space-y-4">
        {projects.map((p) => (
          <Card key={p.id} className="border-border/80">
            <CardHeader className="pb-3">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    {p.verificationStatus === "VERIFIED" ? (
                      <VerifiedProjectBadge />
                    ) : p.verificationStatus === "PENDING" ? (
                      <Badge
                        variant="secondary"
                        className="gap-1 text-amber-700 dark:text-amber-300"
                      >
                        <Clock className="size-3" />
                        Pending Admin Review
                      </Badge>
                    ) : p.verificationStatus === "REJECTED" ? (
                      <Badge variant="destructive" className="gap-1">
                        <AlertCircle className="size-3" />
                        Verification Rejected
                      </Badge>
                    ) : (
                      <Badge variant="outline">Unverified</Badge>
                    )}

                    {p.liveUrl && (
                      <a
                        href={p.liveUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
                      >
                        <span>Live Link</span>
                        <ExternalLink className="size-3" />
                      </a>
                    )}
                  </div>

                  <CardTitle className="text-base font-semibold">
                    {p.title}
                  </CardTitle>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {(p.verificationStatus === "UNVERIFIED" ||
                    p.verificationStatus === "REJECTED") &&
                    p.proofUrl && (
                      <Button
                        type="button"
                        size="xs"
                        variant="default"
                        disabled={isPending}
                        onClick={() => handleSubmitExistingForVerification(p.id)}
                      >
                        <Send className="mr-1 size-3" />
                        Submit for Verification
                      </Button>
                    )}
                  <Button
                    type="button"
                    size="xs"
                    variant="outline"
                    disabled={isPending}
                    onClick={() => openEdit(p)}
                  >
                    <Pencil className="mr-1 size-3" />
                    Edit
                  </Button>
                  <Button
                    type="button"
                    size="xs"
                    variant="ghost"
                    disabled={isPending}
                    onClick={() => handleDelete(p.id)}
                    className="text-destructive hover:text-destructive"
                  >
                    <Trash2 className="size-3.5" />
                  </Button>
                </div>
              </div>
            </CardHeader>

            <CardContent className="space-y-3 text-xs">
              {p.verificationStatus === "REJECTED" && p.rejectionReason && (
                <div className="rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-destructive">
                  <strong>Reviewer Feedback:</strong> {p.rejectionReason}
                </div>
              )}

              <div className="grid gap-3 sm:grid-cols-3">
                <div className="rounded-lg border border-border/60 bg-muted/20 p-2.5">
                  <span className="font-semibold text-muted-foreground uppercase">
                    Problem:
                  </span>
                  <p className="mt-1 text-foreground/90">{p.problem}</p>
                </div>
                <div className="rounded-lg border border-border/60 bg-muted/20 p-2.5">
                  <span className="font-semibold text-muted-foreground uppercase">
                    Solution:
                  </span>
                  <p className="mt-1 text-foreground/90">{p.solution}</p>
                </div>
                <div className="rounded-lg border border-border/60 bg-muted/20 p-2.5">
                  <span className="font-semibold text-muted-foreground uppercase">
                    Outcome:
                  </span>
                  <p className="mt-1 text-foreground/90">{p.outcome}</p>
                </div>
              </div>

              {p.proofUrl && (
                <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                  <Lock className="size-3 text-emerald-600 dark:text-emerald-400" />
                  <span>Private Proof Attached:</span>
                  <a
                    href={p.proofUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="truncate font-mono underline hover:text-foreground"
                  >
                    {p.proofUrl}
                  </a>
                </div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
