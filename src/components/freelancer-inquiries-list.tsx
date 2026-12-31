"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  Archive,
  Building2,
  CheckCircle2,
  ExternalLink,
  Inbox,
  XCircle,
} from "lucide-react";
import type { InquiryStatus } from "@prisma/client";
import {
  respondToInquiryAction,
  updateInquiryStatusAction,
} from "@/app/actions/freelancer";
import {
  AcceptInquiryDialog,
  type SharedContactPreview,
} from "@/components/accept-inquiry-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { cn } from "@/lib/utils";

export interface FreelancerInquiryItem {
  id: string;
  budgetRange: string;
  timeline: string;
  scope: string;
  status: InquiryStatus;
  freelancerNote: string | null;
  respondedAt: string | null;
  createdAt: string;
  client: {
    companyName: string;
    websiteUrl: string | null;
    linkedinUrl: string | null;
    contactName: string | null;
  };
}

export function FreelancerInquiriesList({
  inquiries,
  sharedContact,
}: {
  inquiries: FreelancerInquiryItem[];
  sharedContact: SharedContactPreview;
}) {
  const router = useRouter();
  const [pendingId, setPendingId] = React.useState<string | null>(null);

  const handleDecline = async (inquiryId: string) => {
    setPendingId(inquiryId);
    const res = await respondToInquiryAction({
      inquiryId,
      decision: "DECLINED",
    });
    setPendingId(null);

    if (!res.ok) {
      toast.error(res.error);
      return;
    }

    toast.success(res.message);
    router.refresh();
  };

  const handleArchive = async (inquiryId: string) => {
    setPendingId(inquiryId);
    const res = await updateInquiryStatusAction({
      inquiryId,
      status: "ARCHIVED",
    });
    setPendingId(null);

    if (!res.ok) {
      toast.error(res.error);
      return;
    }

    toast.success(res.message);
    router.refresh();
  };

  return (
    <Card className="border-border/80">
      <CardHeader className="border-b border-border/60 pb-4">
        <CardTitle className="text-lg font-semibold">
          Incoming Client Inquiries ({inquiries.length})
        </CardTitle>
        <CardDescription>
          Direct zero-fee hiring leads from onboarded clients with verified company websites or LinkedIn profiles. Accept an inquiry to automatically reveal your contact email and booking link.
        </CardDescription>
      </CardHeader>

      <CardContent className="pt-5">
        {inquiries.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border py-12 text-center">
            <Inbox className="mb-2.5 size-7 text-muted-foreground" />
            <p className="text-sm font-medium text-foreground">
              No direct inquiries yet
            </p>
            <p className="mt-1 max-w-sm text-xs text-muted-foreground">
              Verify your Upwork/Fiverr profile and share your public{" "}
              <code>/u/[username]</code> URL to start receiving 0%-fee client leads.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {inquiries.map((inq) => (
              <div
                key={inq.id}
                className="rounded-xl border border-border/80 bg-muted/20 p-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-foreground">
                        <Building2 className="size-4 text-muted-foreground" />
                        {inq.client.companyName}
                      </span>
                      {inq.client.contactName ? (
                        <span className="text-xs text-muted-foreground">
                          · {inq.client.contactName}
                        </span>
                      ) : null}
                      <Badge
                        variant={
                          inq.status === "NEW"
                            ? "default"
                            : inq.status === "ACCEPTED"
                              ? "secondary"
                              : "outline"
                        }
                        className={cn(
                          "text-[10px]",
                          inq.status === "ACCEPTED" &&
                            "border-emerald-500/30 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
                          inq.status === "DECLINED" &&
                            "border-destructive/30 text-muted-foreground"
                        )}
                      >
                        {inq.status}
                      </Badge>
                    </div>

                    <div className="mt-1.5 flex flex-wrap items-center gap-3 text-xs">
                      {inq.client.websiteUrl ? (
                        <a
                          href={inq.client.websiteUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-medium text-foreground/80 hover:text-foreground hover:underline"
                        >
                          <span>Company Website</span>
                          <ExternalLink className="size-3" />
                        </a>
                      ) : null}
                      {inq.client.linkedinUrl ? (
                        <a
                          href={inq.client.linkedinUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-medium text-foreground/80 hover:text-foreground hover:underline"
                        >
                          <span>Client LinkedIn</span>
                          <ExternalLink className="size-3" />
                        </a>
                      ) : null}
                      <span className="text-muted-foreground">
                        Received {new Date(inq.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {inq.status === "NEW" ? (
                      <>
                        <AcceptInquiryDialog
                          inquiryId={inq.id}
                          companyName={inq.client.companyName}
                          contactName={inq.client.contactName}
                          sharedContact={sharedContact}
                          disabled={pendingId === inq.id}
                        />
                        <Button
                          type="button"
                          size="xs"
                          variant="outline"
                          disabled={pendingId === inq.id}
                          onClick={() => handleDecline(inq.id)}
                        >
                          <XCircle className="mr-1 size-3" />
                          Decline
                        </Button>
                      </>
                    ) : null}

                    {(inq.status === "ACCEPTED" || inq.status === "DECLINED") ? (
                      <Button
                        type="button"
                        size="xs"
                        variant="ghost"
                        disabled={pendingId === inq.id}
                        title={
                          inq.status === "ACCEPTED"
                            ? "Archiving removes your unlocked contact details from the client's dashboard"
                            : "Archive inquiry"
                        }
                        onClick={() => handleArchive(inq.id)}
                      >
                        <Archive className="mr-1 size-3" />
                        Archive
                      </Button>
                    ) : null}
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap gap-2 text-xs">
                  <span className="rounded-md border border-border bg-background px-2.5 py-1 font-medium">
                    Budget: {inq.budgetRange}
                  </span>
                  <span className="rounded-md border border-border bg-background px-2.5 py-1 font-medium">
                    Timeline: {inq.timeline}
                  </span>
                </div>

                <p className="mt-3 whitespace-pre-line text-xs leading-relaxed text-foreground/90">
                  {inq.scope}
                </p>

                {inq.status === "ACCEPTED" ? (
                  <div className="mt-3 rounded-lg border border-emerald-500/30 bg-emerald-500/5 px-3 py-2.5 text-xs">
                    <div className="flex items-center gap-1.5 font-medium text-emerald-700 dark:text-emerald-300">
                      <CheckCircle2 className="size-3.5 shrink-0" />
                      <span>
                        Contact details revealed to {inq.client.companyName}
                      </span>
                    </div>
                    {inq.freelancerNote ? (
                      <p className="mt-1.5 whitespace-pre-line text-muted-foreground">
                        <span className="font-medium text-foreground">
                          Your note:
                        </span>{" "}
                        &ldquo;{inq.freelancerNote}&rdquo;
                      </p>
                    ) : null}
                  </div>
                ) : null}
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
