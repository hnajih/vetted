import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowUpRight, Compass, Send } from "lucide-react";
import { auth, getDashboardPathForRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ClientProfileForm } from "@/components/client-profile-form";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function ClientDashboardPage() {
  const session = await auth();
  if (!session?.user?.id) {
    redirect("/login?callbackUrl=/dashboard/client");
  }

  if (session.user.role !== "CLIENT" && session.user.role !== "ADMIN") {
    redirect(getDashboardPathForRole(session.user.role));
  }

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: {
      name: true,
      clientProfile: {
        include: {
          inquiries: {
            orderBy: { createdAt: "desc" },
            include: {
              freelancer: {
                select: {
                  username: true,
                  headline: true,
                  hourlyRate: true,
                  user: {
                    select: { name: true },
                  },
                },
              },
            },
          },
        },
      },
    },
  });

  const cp = user?.clientProfile;
  const isOnboarded = Boolean(cp && (cp.websiteUrl || cp.linkedinUrl));
  const inquiries = cp?.inquiries ?? [];

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-10">
      <div className="mb-8 flex flex-col justify-between gap-4 border-b border-border/70 pb-5 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            Client Hiring Workspace
          </h1>
          <p className="text-sm text-muted-foreground">
            Manage your verified company profile and track direct zero-fee hiring inquiries.
          </p>
        </div>

        <Link
          href="/explore"
          className={cn(
            buttonVariants({ variant: "default", size: "sm" }),
            "w-fit gap-1.5"
          )}
        >
          <Compass className="size-4" />
          <span>Explore Verified Talent</span>
        </Link>
      </div>

      <div className="space-y-8">
        <ClientProfileForm
          initialData={{
            isOnboarded,
            name: user?.name || "",
            companyName: cp?.companyName || "",
            websiteUrl: cp?.websiteUrl || "",
            linkedinUrl: cp?.linkedinUrl || "",
          }}
        />

        <Card className="border-border/80">
          <CardHeader className="border-b border-border/60 pb-4">
            <CardTitle className="text-lg font-semibold">
              Sent Direct Inquiries ({inquiries.length})
            </CardTitle>
            <CardDescription>
              Track the status of your direct project proposals across vetted specialists.
            </CardDescription>
          </CardHeader>

          <CardContent className="pt-5">
            {inquiries.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border py-12 text-center">
                <Send className="mb-2.5 size-7 text-muted-foreground" />
                <p className="text-sm font-medium text-foreground">
                  No hiring inquiries sent yet
                </p>
                <p className="mt-1 max-w-sm text-xs text-muted-foreground">
                  Browse verified engineers and designers in the directory and send a direct inquiry on their profile.
                </p>
                <Link
                  href="/explore"
                  className={cn(
                    buttonVariants({ variant: "outline", size: "sm" }),
                    "mt-4"
                  )}
                >
                  Browse Directory
                </Link>
              </div>
            ) : (
              <div className="space-y-4">
                {inquiries.map((inq) => {
                  const freelancerName =
                    inq.freelancer.user.name || `@${inq.freelancer.username}`;
                  return (
                    <div
                      key={inq.id}
                      className="rounded-xl border border-border/80 bg-muted/20 p-4"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <div className="flex items-center gap-2">
                            <Link
                              href={`/u/${inq.freelancer.username}`}
                              className="inline-flex items-center gap-1 text-sm font-semibold text-foreground hover:underline"
                            >
                              <span>{freelancerName}</span>
                              <ArrowUpRight className="size-3.5" />
                            </Link>
                            <span className="text-xs text-muted-foreground">
                              (${inq.freelancer.hourlyRate}/hr)
                            </span>
                          </div>
                          <p className="text-xs text-muted-foreground">
                            {inq.freelancer.headline}
                          </p>
                        </div>

                        <div className="flex items-center gap-2">
                          <Badge
                            variant={
                              inq.status === "REPLIED"
                                ? "default"
                                : inq.status === "NEW"
                                  ? "secondary"
                                  : "outline"
                            }
                          >
                            {inq.status === "NEW"
                              ? "Sent · Awaiting Reply"
                              : inq.status === "REPLIED"
                                ? "Freelancer Replied"
                                : "Archived"}
                          </Badge>
                          <span className="text-[11px] text-muted-foreground">
                            {new Date(inq.createdAt).toLocaleDateString()}
                          </span>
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
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
