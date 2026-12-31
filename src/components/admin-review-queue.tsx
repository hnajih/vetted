"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  BadgeCheck,
  CheckCircle2,
  Copy,
  ExternalLink,
  FolderCheck,
  Lock,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import type { Platform } from "@prisma/client";
import {
  reviewPlatformVerificationAction,
  reviewPortfolioProjectAction,
} from "@/app/actions/admin";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export interface PendingPlatformVerificationDto {
  id: string;
  platform: Platform;
  profileUrl: string;
  verificationCode: string;
  createdAt: string;
  freelancer: {
    username: string;
    headline: string;
    name: string | null;
  };
}

export interface PendingPortfolioProjectDto {
  id: string;
  title: string;
  problem: string;
  solution: string;
  outcome: string;
  liveUrl: string | null;
  proofUrl: string | null;
  createdAt: string;
  freelancer: {
    username: string;
    headline: string;
    name: string | null;
  };
}

export function AdminReviewQueue({
  platformQueue,
  portfolioQueue,
}: {
  platformQueue: PendingPlatformVerificationDto[];
  portfolioQueue: PendingPortfolioProjectDto[];
}) {
  const router = useRouter();
  const [pendingId, setPendingId] = React.useState<string | null>(null);
  const [rejectingId, setRejectingId] = React.useState<string | null>(null);
  const [rejectionReason, setRejectionReason] = React.useState("");

  const handleCopyCode = async (code: string) => {
    await navigator.clipboard.writeText(code);
    toast.success(`Copied ${code}`);
  };

  const handlePlatformDecision = async (
    id: string,
    decision: "APPROVE" | "REJECT"
  ) => {
    if (decision === "REJECT" && rejectionReason.trim().length < 5) {
      toast.error("Please enter a rejection reason (at least 5 characters).");
      return;
    }

    setPendingId(id);
    const res = await reviewPlatformVerificationAction({
      id,
      decision,
      rejectionReason: decision === "REJECT" ? rejectionReason : undefined,
    });
    setPendingId(null);

    if (!res.ok) {
      toast.error(res.error);
      return;
    }

    toast.success(res.message);
    setRejectingId(null);
    setRejectionReason("");
    router.refresh();
  };

  const handlePortfolioDecision = async (
    id: string,
    decision: "APPROVE" | "REJECT"
  ) => {
    if (decision === "REJECT" && rejectionReason.trim().length < 5) {
      toast.error("Please enter a rejection reason (at least 5 characters).");
      return;
    }

    setPendingId(id);
    const res = await reviewPortfolioProjectAction({
      id,
      decision,
      rejectionReason: decision === "REJECT" ? rejectionReason : undefined,
    });
    setPendingId(null);

    if (!res.ok) {
      toast.error(res.error);
      return;
    }

    toast.success(res.message);
    setRejectingId(null);
    setRejectionReason("");
    router.refresh();
  };

  return (
    <Tabs defaultValue="platform" className="space-y-6">
      <TabsList className="h-9">
        <TabsTrigger value="platform" className="gap-2 px-3">
          <BadgeCheck className="size-4" />
          <span>Platform Verifications</span>
          <Badge variant="secondary" className="ml-0.5 text-[11px]">
            {platformQueue.length}
          </Badge>
        </TabsTrigger>

        <TabsTrigger value="portfolio" className="gap-2 px-3">
          <FolderCheck className="size-4" />
          <span>Portfolio Verifications</span>
          <Badge variant="secondary" className="ml-0.5 text-[11px]">
            {portfolioQueue.length}
          </Badge>
        </TabsTrigger>
      </TabsList>

      {/* TAB 1: Platform Bio-Code Verifications */}
      <TabsContent value="platform" className="space-y-4">
        {platformQueue.length === 0 ? (
          <Card className="border-dashed border-border">
            <CardContent className="flex flex-col items-center justify-center py-14 text-center">
              <CheckCircle2 className="mb-2.5 size-8 text-emerald-600 dark:text-emerald-400" />
              <p className="text-sm font-semibold text-foreground">
                Platform Verification Queue Clear
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                All submitted bio-code verification requests have been reviewed.
              </p>
            </CardContent>
          </Card>
        ) : (
          platformQueue.map((item) => {
            const isRejecting = rejectingId === item.id;
            const isBusy = pendingId === item.id;
            const freelancerName =
              item.freelancer.name || `@${item.freelancer.username}`;

            return (
              <Card key={item.id} className="border-border/80">
                <CardHeader className="pb-3">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="outline" className="font-semibold">
                          {item.platform}
                        </Badge>
                        <Link
                          href={`/u/${item.freelancer.username}`}
                          className="text-base font-semibold text-foreground hover:underline"
                        >
                          {freelancerName}
                        </Link>
                        <span className="text-xs text-muted-foreground">
                          (@{item.freelancer.username})
                        </span>
                      </div>
                      <CardDescription>{item.freelancer.headline}</CardDescription>
                    </div>

                    <span className="text-xs text-muted-foreground">
                      Submitted {new Date(item.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                </CardHeader>

                <CardContent className="space-y-4">
                  <div className="grid gap-3 rounded-xl border border-border/80 bg-muted/25 p-4 sm:grid-cols-2">
                    <div className="space-y-1">
                      <div className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                        External Profile URL to Inspect
                      </div>
                      <a
                        href={item.profileUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 break-all text-xs font-medium text-foreground underline underline-offset-3 hover:opacity-80"
                      >
                        <span>{item.profileUrl}</span>
                        <ExternalLink className="size-3.5 shrink-0" />
                      </a>
                    </div>

                    <div className="space-y-1">
                      <div className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                        Expected Bio Verification Code
                      </div>
                      <div className="flex items-center gap-2">
                        <code className="rounded-md border border-emerald-500/35 bg-emerald-500/10 px-2.5 py-1 font-mono text-sm font-bold text-emerald-700 dark:text-emerald-300">
                          {item.verificationCode}
                        </code>
                        <Button
                          type="button"
                          variant="ghost"
                          size="xs"
                          onClick={() => handleCopyCode(item.verificationCode)}
                        >
                          <Copy className="mr-1 size-3" />
                          Copy
                        </Button>
                      </div>
                    </div>
                  </div>

                  {isRejecting ? (
                    <div className="space-y-3 rounded-xl border border-destructive/40 bg-destructive/5 p-4">
                      <div className="space-y-1.5">
                        <Label
                          htmlFor={`reject-reason-${item.id}`}
                          className="text-xs font-semibold text-destructive"
                        >
                          Rejection Reason (sent to freelancer)
                        </Label>
                        <Textarea
                          id={`reject-reason-${item.id}`}
                          rows={2}
                          value={rejectionReason}
                          onChange={(e) => setRejectionReason(e.target.value)}
                          placeholder={`e.g. Could not find ${item.verificationCode} in your public ${item.platform} profile bio.`}
                        />
                      </div>
                      <div className="flex justify-end gap-2">
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          disabled={isBusy}
                          onClick={() => {
                            setRejectingId(null);
                            setRejectionReason("");
                          }}
                        >
                          Cancel
                        </Button>
                        <Button
                          type="button"
                          variant="destructive"
                          size="sm"
                          disabled={isBusy}
                          onClick={() =>
                            handlePlatformDecision(item.id, "REJECT")
                          }
                        >
                          Confirm Rejection
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center justify-end gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={isBusy}
                        onClick={() => {
                          setRejectingId(item.id);
                          setRejectionReason("");
                        }}
                        className="gap-1.5 text-destructive hover:text-destructive"
                      >
                        <XCircle className="size-4" />
                        <span>Reject</span>
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        disabled={isBusy}
                        onClick={() =>
                          handlePlatformDecision(item.id, "APPROVE")
                        }
                        className="gap-1.5"
                      >
                        <CheckCircle2 className="size-4" />
                        <span>{isBusy ? "Approving..." : "Approve"}</span>
                      </Button>
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })
        )}
      </TabsContent>

      {/* TAB 2: Portfolio Project Verifications */}
      <TabsContent value="portfolio" className="space-y-4">
        {portfolioQueue.length === 0 ? (
          <Card className="border-dashed border-border">
            <CardContent className="flex flex-col items-center justify-center py-14 text-center">
              <ShieldCheck className="mb-2.5 size-8 text-emerald-600 dark:text-emerald-400" />
              <p className="text-sm font-semibold text-foreground">
                Portfolio Verification Queue Clear
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                All pending portfolio case studies have been reviewed.
              </p>
            </CardContent>
          </Card>
        ) : (
          portfolioQueue.map((project) => {
            const isRejecting = rejectingId === project.id;
            const isBusy = pendingId === project.id;
            const freelancerName =
              project.freelancer.name || `@${project.freelancer.username}`;

            return (
              <Card key={project.id} className="border-border/80">
                <CardHeader className="pb-3">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1">
                      <CardTitle className="text-base font-semibold">
                        {project.title}
                      </CardTitle>
                      <CardDescription>
                        Submitted by{" "}
                        <Link
                          href={`/u/${project.freelancer.username}`}
                          className="font-medium text-foreground hover:underline"
                        >
                          {freelancerName} (@{project.freelancer.username})
                        </Link>
                      </CardDescription>
                    </div>
                    <span className="text-xs text-muted-foreground">
                      Submitted {new Date(project.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                </CardHeader>

                <CardContent className="space-y-4 text-xs">
                  <div className="grid gap-3 sm:grid-cols-3">
                    <div className="rounded-lg border border-border/60 bg-muted/20 p-3">
                      <span className="font-semibold text-muted-foreground uppercase">
                        Problem
                      </span>
                      <p className="mt-1 leading-relaxed text-foreground/90">
                        {project.problem}
                      </p>
                    </div>
                    <div className="rounded-lg border border-border/60 bg-muted/20 p-3">
                      <span className="font-semibold text-muted-foreground uppercase">
                        Solution
                      </span>
                      <p className="mt-1 leading-relaxed text-foreground/90">
                        {project.solution}
                      </p>
                    </div>
                    <div className="rounded-lg border border-border/60 bg-muted/20 p-3">
                      <span className="font-semibold text-muted-foreground uppercase">
                        Outcome
                      </span>
                      <p className="mt-1 leading-relaxed text-foreground/90">
                        {project.outcome}
                      </p>
                    </div>
                  </div>

                  {/* Live URL & Private Proof URL */}
                  <div className="grid gap-3 rounded-xl border border-border/80 bg-muted/25 p-4 sm:grid-cols-2">
                    <div className="space-y-1">
                      <div className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                        Public Live URL
                      </div>
                      {project.liveUrl ? (
                        <a
                          href={project.liveUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 break-all font-medium text-foreground underline underline-offset-3 hover:opacity-80"
                        >
                          <span>{project.liveUrl}</span>
                          <ExternalLink className="size-3.5 shrink-0" />
                        </a>
                      ) : (
                        <span className="text-muted-foreground">
                          Not provided
                        </span>
                      )}
                    </div>

                    <div className="space-y-1">
                      <div className="flex items-center gap-1 text-[11px] font-semibold tracking-wider text-emerald-700 uppercase dark:text-emerald-300">
                        <Lock className="size-3" />
                        <span>Private Proof URL (Admin Only)</span>
                      </div>
                      {project.proofUrl ? (
                        <a
                          href={project.proofUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 break-all font-mono font-medium text-foreground underline underline-offset-3 hover:opacity-80"
                        >
                          <span>{project.proofUrl}</span>
                          <ExternalLink className="size-3.5 shrink-0" />
                        </a>
                      ) : (
                        <span className="text-destructive">
                          No private proof URL attached
                        </span>
                      )}
                    </div>
                  </div>

                  {isRejecting ? (
                    <div className="space-y-3 rounded-xl border border-destructive/40 bg-destructive/5 p-4">
                      <div className="space-y-1.5">
                        <Label
                          htmlFor={`reject-proj-reason-${project.id}`}
                          className="text-xs font-semibold text-destructive"
                        >
                          Rejection Reason (sent to freelancer)
                        </Label>
                        <Textarea
                          id={`reject-proj-reason-${project.id}`}
                          rows={2}
                          value={rejectionReason}
                          onChange={(e) => setRejectionReason(e.target.value)}
                          placeholder="e.g. Private Loom walkthrough link requires access permission—please set link visibility to Anyone with Link."
                        />
                      </div>
                      <div className="flex justify-end gap-2">
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          disabled={isBusy}
                          onClick={() => {
                            setRejectingId(null);
                            setRejectionReason("");
                          }}
                        >
                          Cancel
                        </Button>
                        <Button
                          type="button"
                          variant="destructive"
                          size="sm"
                          disabled={isBusy}
                          onClick={() =>
                            handlePortfolioDecision(project.id, "REJECT")
                          }
                        >
                          Confirm Rejection
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center justify-end gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={isBusy}
                        onClick={() => {
                          setRejectingId(project.id);
                          setRejectionReason("");
                        }}
                        className="gap-1.5 text-destructive hover:text-destructive"
                      >
                        <XCircle className="size-4" />
                        <span>Reject</span>
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        disabled={isBusy}
                        onClick={() =>
                          handlePortfolioDecision(project.id, "APPROVE")
                        }
                        className="gap-1.5"
                      >
                        <ShieldCheck className="size-4" />
                        <span>{isBusy ? "Verifying..." : "Verify"}</span>
                      </Button>
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })
        )}
      </TabsContent>
    </Tabs>
  );
}
