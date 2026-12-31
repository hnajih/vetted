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
} from "lucide-react";
import type { InquiryStatus } from "@prisma/client";
import { updateInquiryStatusAction } from "@/app/actions/freelancer";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export interface FreelancerInquiryItem {
  id: string;
  budgetRange: string;
  timeline: string;
  scope: string;
  status: InquiryStatus;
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
}: {
  inquiries: FreelancerInquiryItem[];
}) {
  const router = useRouter();
  const [pendingId, setPendingId] = React.useState<string | null>(null);

  const handleStatusChange = async (
    inquiryId: string,
    status: InquiryStatus
  ) => {
    setPendingId(inquiryId);
    const res = await updateInquiryStatusAction({ inquiryId, status });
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
          Direct zero-fee hiring leads from onboarded clients with verified company websites or LinkedIn profiles.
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
                      {inq.client.contactName && (
                        <span className="text-xs text-muted-foreground">
                          · {inq.client.contactName}
                        </span>
                      )}
                      <Badge
                        variant={
                          inq.status === "NEW"
                            ? "default"
                            : inq.status === "REPLIED"
                              ? "secondary"
                              : "outline"
                        }
                        className="text-[10px]"
                      >
                        {inq.status}
                      </Badge>
                    </div>

                    <div className="mt-1.5 flex flex-wrap items-center gap-3 text-xs">
                      {inq.client.websiteUrl && (
                        <a
                          href={inq.client.websiteUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-medium text-foreground/80 hover:text-foreground hover:underline"
                        >
                          <span>Company Website</span>
                          <ExternalLink className="size-3" />
                        </a>
                      )}
                      {inq.client.linkedinUrl && (
                        <a
                          href={inq.client.linkedinUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-medium text-foreground/80 hover:text-foreground hover:underline"
                        >
                          <span>Client LinkedIn</span>
                          <ExternalLink className="size-3" />
                        </a>
                      )}
                      <span className="text-muted-foreground">
                        Received {new Date(inq.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {inq.status !== "REPLIED" && (
                      <Button
                        type="button"
                        size="xs"
                        variant="outline"
                        disabled={pendingId === inq.id}
                        onClick={() => handleStatusChange(inq.id, "REPLIED")}
                      >
                        <CheckCircle2 className="mr-1 size-3" />
                        Mark Replied
                      </Button>
                    )}
                    {inq.status !== "ARCHIVED" && (
                      <Button
                        type="button"
                        size="xs"
                        variant="ghost"
                        disabled={pendingId === inq.id}
                        onClick={() => handleStatusChange(inq.id, "ARCHIVED")}
                      >
                        <Archive className="mr-1 size-3" />
                        Archive
                      </Button>
                    )}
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
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
