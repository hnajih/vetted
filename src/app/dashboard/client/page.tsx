import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ArrowUpRight,
  Calendar,
  Compass,
  Mail,
  Send,
  Unlock,
} from "lucide-react";
import { auth, getDashboardPathForRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ClientProfileForm } from "@/components/client-profile-form";
import { CopyButton } from "@/components/copy-button";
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

  // SECURITY: Base inquiry query strictly omits freelancer bookingUrl,
  // directContactEmail, user.email, and freelancerNote so non-ACCEPTED inquiries
  // never load private contact details from the database.
  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: {
      name: true,
      clientProfile: {
        select: {
          id: true,
          companyName: true,
          websiteUrl: true,
          linkedinUrl: true,
          inquiries: {
            orderBy: { createdAt: "desc" },
            select: {
              id: true,
              budgetRange: true,
              timeline: true,
              scope: true,
              status: true,
              createdAt: true,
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

  // SECURITY: Query private contact fields ONLY for inquiries with status === "ACCEPTED".
  const unlockedRows = cp
    ? await prisma.inquiry.findMany({
        where: {
          clientId: cp.id,
          status: "ACCEPTED",
        },
        select: {
          id: true,
          freelancerNote: true,
          freelancer: {
            select: {
              bookingUrl: true,
              directContactEmail: true,
              user: {
                select: {
                  email: true,
                },
              },
            },
          },
        },
      })
    : [];

  const unlockedById = new Map(
    unlockedRows.map((row) => [
      row.id,
      {
        freelancerNote: row.freelancerNote,
        bookingUrl: row.freelancer.bookingUrl,
        email: row.freelancer.directContactEmail ?? row.freelancer.user.email,
      },
    ])
  );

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
              Track the status of your direct project proposals across vetted specialists. Once a freelancer accepts, their direct email and booking link unlock automatically below.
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
                  const unlocked =
                    inq.status === "ACCEPTED"
                      ? unlockedById.get(inq.id)
                      : undefined;

                  return (
                    <div
                      key={inq.id}
                      className={cn(
                        "rounded-xl border border-border/80 bg-muted/20 p-4",
                        unlocked && "border-emerald-500/35"
                      )}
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
                              inq.status === "ACCEPTED"
                                ? "default"
                                : inq.status === "NEW"
                                  ? "secondary"
                                  : "outline"
                            }
                            className={cn(
                              inq.status === "ACCEPTED" &&
                                "border-emerald-500/30 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
                              inq.status === "DECLINED" &&
                                "border-destructive/30 text-muted-foreground"
                            )}
                          >
                            {inq.status === "NEW"
                              ? "Sent · Awaiting Reply"
                              : inq.status === "ACCEPTED"
                                ? "Accepted · Contact Unlocked"
                                : inq.status === "DECLINED"
                                  ? "Declined"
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

                      {unlocked ? (
                        <div className="mt-4 space-y-3 rounded-xl border border-emerald-500/35 bg-emerald-500/5 p-4">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                              <Unlock className="size-3.5" />
                              <span>Contact Unlocked</span>
                            </div>
                            <span className="text-[11px] text-muted-foreground">
                              0% platform fees — connect directly off-platform
                            </span>
                          </div>

                          {unlocked.freelancerNote ? (
                            <blockquote className="rounded-lg border border-emerald-500/20 bg-background/80 px-3 py-2.5 text-xs leading-relaxed text-foreground/90">
                              <div className="mb-0.5 text-[11px] font-medium text-muted-foreground">
                                Note from {freelancerName}
                              </div>
                              <p className="whitespace-pre-line">
                                &ldquo;{unlocked.freelancerNote}&rdquo;
                              </p>
                            </blockquote>
                          ) : null}

                          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                            <div className="flex flex-wrap items-center gap-2 text-xs">
                              <span className="inline-flex items-center gap-1.5 font-medium text-muted-foreground">
                                <Mail className="size-3.5 text-emerald-600 dark:text-emerald-400" />
                                <span>Direct Email:</span>
                              </span>
                              <a
                                href={`mailto:${unlocked.email}`}
                                className="font-semibold text-foreground underline underline-offset-2 hover:text-emerald-700 dark:hover:text-emerald-300"
                              >
                                {unlocked.email}
                              </a>
                              <CopyButton
                                value={unlocked.email}
                                label={`Copy ${freelancerName}'s email`}
                              />
                            </div>

                            {unlocked.bookingUrl ? (
                              <a
                                href={unlocked.bookingUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className={cn(
                                  buttonVariants({
                                    variant: "default",
                                    size: "sm",
                                  }),
                                  "w-fit gap-1.5"
                                )}
                              >
                                <Calendar className="size-3.5" />
                                <span>Book a Call</span>
                                <ArrowUpRight className="size-3.5" />
                              </a>
                            ) : null}
                          </div>
                        </div>
                      ) : null}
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
