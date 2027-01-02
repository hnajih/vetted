import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, Inbox } from "lucide-react";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { FreelancerProfileForm } from "@/components/freelancer-profile-form";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function FreelancerDashboardPage() {
  const session = await auth();
  if (!session?.user?.id) {
    redirect("/login");
  }

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: {
      name: true,
      email: true,
      freelancerProfile: {
        select: {
          username: true,
          headline: true,
          bio: true,
          skills: true,
          hourlyRate: true,
          availability: true,
          introVideoUrl: true,
          avatarUrl: true,
          bookingUrl: true,
          directContactEmail: true,
          _count: {
            select: {
              inquiries: { where: { status: "NEW" } },
            },
          },
        },
      },
    },
  });

  const fp = user?.freelancerProfile;
  const defaultSlug = (user?.name || "freelancer")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  const newInquiryCount = fp?._count.inquiries ?? 0;

  return (
    <div className="space-y-6">
      {newInquiryCount > 0 && (
        <div className="flex flex-col justify-between gap-3 rounded-xl border border-emerald-500/30 bg-emerald-500/5 px-4 py-3 sm:flex-row sm:items-center">
          <div className="flex items-center gap-2.5 text-sm text-foreground">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
              <Inbox className="size-4" />
            </span>
            <span>
              You have{" "}
              <strong className="font-semibold">
                {newInquiryCount} new{" "}
                {newInquiryCount === 1 ? "inquiry" : "inquiries"}
              </strong>{" "}
              waiting for a response.
            </span>
          </div>
          <Link
            href="/dashboard/freelancer/inquiries"
            className={cn(
              buttonVariants({ variant: "outline", size: "sm" }),
              "w-fit gap-1.5 border-emerald-500/35 bg-background hover:bg-emerald-500/10"
            )}
          >
            <span>View inquiries</span>
            <ArrowRight className="size-3.5" />
          </Link>
        </div>
      )}

      <FreelancerProfileForm
        initialData={{
          hasProfile: Boolean(fp),
          name: user?.name || "",
          accountEmail: user?.email || "",
          username: fp?.username || defaultSlug,
          headline: fp?.headline || "",
          bio: fp?.bio || "",
          skills: fp?.skills || [],
          hourlyRate: fp?.hourlyRate ?? 100,
          availability: fp?.availability ?? "AVAILABLE",
          introVideoUrl: fp?.introVideoUrl || "",
          avatarUrl: fp?.avatarUrl || "",
          bookingUrl: fp?.bookingUrl || "",
          directContactEmail: fp?.directContactEmail || "",
        }}
      />
    </div>
  );
}
