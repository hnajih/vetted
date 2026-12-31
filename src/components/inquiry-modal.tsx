"use client";

import * as React from "react";
import Link from "next/link";
import { toast } from "sonner";
import { CheckCircle2, Lock, Send, ShieldCheck } from "lucide-react";
import type { Role } from "@prisma/client";
import { createInquiryAction } from "@/app/actions/client";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button, buttonVariants } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

const BUDGET_OPTIONS = [
  "Under $2,500",
  "$2,500 – $5,000",
  "$5,000 – $10,000",
  "$10,000 – $25,000",
  "$25,000+",
  "Ongoing Hourly Retainer",
];

const TIMELINE_OPTIONS = [
  "Immediate (Within 1 week)",
  "2–4 weeks",
  "1–3 months",
  "3+ months / Ongoing",
  "Flexible",
];

export function InquiryModal({
  freelancerId,
  freelancerName,
  username,
  hourlyRate,
  viewerRole,
  hasCompletedClientProfile,
}: {
  freelancerId: string;
  freelancerName: string;
  username: string;
  hourlyRate: number;
  viewerRole?: Role | null;
  hasCompletedClientProfile: boolean;
}) {
  const [open, setOpen] = React.useState(false);
  const [isPending, startTransition] = React.useTransition();
  const [budgetRange, setBudgetRange] = React.useState(BUDGET_OPTIONS[2]);
  const [timeline, setTimeline] = React.useState(TIMELINE_OPTIONS[1]);
  const [scope, setScope] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [submitted, setSubmitted] = React.useState(false);

  const callbackPath = `/u/${username}`;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    startTransition(async () => {
      const res = await createInquiryAction({
        freelancerId,
        budgetRange,
        timeline,
        scope,
      });

      if (!res.ok) {
        setError(res.error);
        toast.error(res.error);
        return;
      }

      setSubmitted(true);
      setScope("");
      toast.success(res.message || "Direct inquiry sent!");
    });
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        setOpen(nextOpen);
        if (!nextOpen) {
          setError(null);
          setSubmitted(false);
        }
      }}
    >
      <DialogTrigger
        render={
          <Button size="lg" className="w-full gap-2 sm:w-auto">
            <Send className="size-4" />
            <span>Send Direct Inquiry</span>
          </Button>
        }
      />

      <DialogContent className="sm:max-w-lg">
        {!viewerRole ? (
          <>
            <DialogHeader>
              <DialogTitle>Hire {freelancerName} Directly</DialogTitle>
              <DialogDescription>
                Vetted protects independent specialists from spam and never exposes raw email addresses. Create a free Client account to send a structured hiring inquiry with zero platform fees.
              </DialogDescription>
            </DialogHeader>

            <div className="rounded-lg border border-border/80 bg-muted/40 p-3.5 text-xs text-muted-foreground">
              <div className="flex items-center gap-2 font-medium text-foreground">
                <ShieldCheck className="size-4 text-emerald-600 dark:text-emerald-400" />
                <span>Zero-Fee Direct Engagement</span>
              </div>
              <p className="mt-1">
                Verified clients connect directly at {freelancerName}&apos;s listed{" "}
                <strong className="text-foreground">${hourlyRate}/hr</strong> rate—no 20% marketplace commission.
              </p>
            </div>

            <DialogFooter>
              <Link
                href={`/login?callbackUrl=${encodeURIComponent(callbackPath)}`}
                className={cn(buttonVariants({ variant: "outline" }))}
              >
                Sign in
              </Link>
              <Link
                href={`/signup?role=CLIENT&callbackUrl=${encodeURIComponent(callbackPath)}`}
                className={cn(buttonVariants({ variant: "default" }))}
              >
                Create Client Account
              </Link>
            </DialogFooter>
          </>
        ) : viewerRole !== "CLIENT" ? (
          <>
            <DialogHeader>
              <DialogTitle>Client Account Required</DialogTitle>
              <DialogDescription>
                You are currently signed in as <strong className="text-foreground">{viewerRole}</strong>. Structured hiring inquiries can only be sent from verified Client accounts.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter showCloseButton />
          </>
        ) : !hasCompletedClientProfile ? (
          <>
            <DialogHeader>
              <DialogTitle>Complete Client Verification First</DialogTitle>
              <DialogDescription>
                Before messaging talent on Vetted, clients must add their company name along with a company website or LinkedIn profile.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Link
                href="/dashboard/client"
                className={cn(buttonVariants({ variant: "default" }))}
              >
                Complete Client Onboarding
              </Link>
            </DialogFooter>
          </>
        ) : submitted ? (
          <>
            <DialogHeader>
              <div className="mb-2 flex size-10 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                <CheckCircle2 className="size-5" />
              </div>
              <DialogTitle>Inquiry Sent to {freelancerName}</DialogTitle>
              <DialogDescription>
                Your structured scope, budget range, and timeline have been delivered directly to {freelancerName}&apos;s dashboard. Track status anytime from your Client Dashboard.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter showCloseButton>
              <Link
                href="/dashboard/client"
                className={cn(buttonVariants({ variant: "default" }))}
              >
                View Sent Inquiries
              </Link>
            </DialogFooter>
          </>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <DialogHeader>
              <DialogTitle>Direct Inquiry for {freelancerName}</DialogTitle>
              <DialogDescription>
                Share your project budget, timeline, and scope. Zero commissions or platform lock-in.
              </DialogDescription>
            </DialogHeader>

            {error && (
              <div className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive">
                {error}
              </div>
            )}

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="inquiry-budget">Estimated Budget</Label>
                <select
                  id="inquiry-budget"
                  value={budgetRange}
                  onChange={(e) => setBudgetRange(e.target.value)}
                  className="flex h-8 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm text-foreground outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30"
                >
                  {BUDGET_OPTIONS.map((opt) => (
                    <option
                      key={opt}
                      value={opt}
                      className="bg-popover text-popover-foreground"
                    >
                      {opt}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="inquiry-timeline">Target Timeline</Label>
                <select
                  id="inquiry-timeline"
                  value={timeline}
                  onChange={(e) => setTimeline(e.target.value)}
                  className="flex h-8 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm text-foreground outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30"
                >
                  {TIMELINE_OPTIONS.map((opt) => (
                    <option
                      key={opt}
                      value={opt}
                      className="bg-popover text-popover-foreground"
                    >
                      {opt}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="inquiry-scope">Project Scope & Goals</Label>
              <Textarea
                id="inquiry-scope"
                rows={5}
                required
                minLength={25}
                value={scope}
                onChange={(e) => setScope(e.target.value)}
                placeholder={`Describe what you're building, technical stack or deliverables needed, and how ${freelancerName} can help...`}
              />
              <p className="flex items-center gap-1 text-[11px] text-muted-foreground">
                <Lock className="size-3" />
                <span>
                  Your verified company profile & LinkedIn/website are shared automatically—raw emails stay private.
                </span>
              </p>
            </div>

            <DialogFooter>
              <Button type="submit" disabled={isPending}>
                {isPending ? "Sending Inquiry..." : "Submit Direct Inquiry"}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
