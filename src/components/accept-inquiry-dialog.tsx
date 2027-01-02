"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  Mail,
  Unlock,
} from "lucide-react";
import { respondToInquiryAction } from "@/app/actions/freelancer";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export interface SharedContactPreview {
  email: string;
  isOverrideEmail: boolean;
  bookingUrl: string | null;
}

export function AcceptInquiryDialog({
  inquiryId,
  companyName,
  contactName,
  sharedContact,
  disabled,
}: {
  inquiryId: string;
  companyName: string;
  contactName: string | null;
  sharedContact: SharedContactPreview;
  disabled?: boolean;
}) {
  const router = useRouter();
  const [open, setOpen] = React.useState(false);
  const [isPending, startTransition] = React.useTransition();
  const [note, setNote] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);

  const recipientLabel = contactName
    ? `${contactName} (${companyName})`
    : companyName;

  const handleAccept = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    startTransition(async () => {
      const res = await respondToInquiryAction({
        inquiryId,
        decision: "ACCEPTED",
        freelancerNote: note,
      });

      if (!res.ok) {
        setError(res.error);
        toast.error(res.error);
        return;
      }

      toast.success(res.message || "Inquiry accepted and contact revealed!");
      setOpen(false);
      setNote("");
      router.refresh();
    });
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (isPending) return;
        setOpen(nextOpen);
        if (!nextOpen) {
          setError(null);
        }
      }}
    >
      <DialogTrigger
        render={
          <Button
            type="button"
            size="xs"
            variant="default"
            disabled={disabled}
            className="gap-1"
          >
            <Unlock className="size-3" />
            <span>Accept &amp; Reveal Contact</span>
          </Button>
        }
      />

      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Accept inquiry from {companyName}?</DialogTitle>
          <DialogDescription>
            Accepting unlocks your off-platform contact details for{" "}
            <strong className="font-medium text-foreground">
              {recipientLabel}
            </strong>{" "}
            on their Client Dashboard and sends them an email notification.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleAccept} className="space-y-4">
          {error ? (
            <div className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive">
              {error}
            </div>
          ) : null}

          <div className="space-y-2.5 rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-3.5 text-xs">
            <div className="text-[11px] font-semibold tracking-wide text-emerald-700 uppercase dark:text-emerald-300">
              What will be shared with {companyName}
            </div>

            <div className="flex items-start gap-2 text-foreground">
              <CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5 font-medium">
                  <Mail className="size-3 text-muted-foreground" />
                  <span className="break-all">{sharedContact.email}</span>
                  <span className="text-[11px] font-normal text-muted-foreground">
                    ({sharedContact.isOverrideEmail ? "direct contact email" : "account email"})
                  </span>
                </div>
              </div>
            </div>

            {sharedContact.bookingUrl ? (
              <div className="flex items-start gap-2 text-foreground">
                <CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5 font-medium">
                    <Calendar className="size-3 text-muted-foreground" />
                    <span className="break-all">{sharedContact.bookingUrl}</span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex items-start gap-2 text-muted-foreground">
                <AlertCircle className="mt-0.5 size-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
                <div>
                  <span>No booking link configured — only your email will be shared. </span>
                  <Link
                    href="/dashboard/freelancer"
                    className="font-medium text-foreground underline underline-offset-2"
                  >
                    Add a Cal.com / Calendly link in Profile
                  </Link>
                  .
                </div>
              </div>
            )}
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label htmlFor={`accept-note-${inquiryId}`}>
                Short welcome note (optional)
              </Label>
              <span className="text-[11px] text-muted-foreground">
                {note.length}/500
              </span>
            </div>
            <Textarea
              id={`accept-note-${inquiryId}`}
              rows={3}
              maxLength={500}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Thanks for reaching out! Grab a 30-min slot on my calendar or reply directly by email with your repo/architecture docs."
            />
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={isPending}
              onClick={() => setOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isPending} className="gap-1.5">
              <Unlock className="size-3.5" />
              <span>
                {isPending ? "Accepting..." : "Accept & Reveal Contact"}
              </span>
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
