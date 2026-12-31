import Link from "next/link";
import { redirect } from "next/navigation";
import { ExternalLink } from "lucide-react";
import { auth, getDashboardPathForRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { FreelancerDashboardNav } from "@/components/freelancer-dashboard-nav";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export default async function FreelancerDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();
  if (!session?.user?.id) {
    redirect("/login?callbackUrl=/dashboard/freelancer");
  }

  if (session.user.role !== "FREELANCER" && session.user.role !== "ADMIN") {
    redirect(getDashboardPathForRole(session.user.role));
  }

  const profile = await prisma.freelancerProfile.findUnique({
    where: { userId: session.user.id },
    select: {
      username: true,
      _count: {
        select: {
          inquiries: { where: { status: "NEW" } },
          verifications: { where: { status: "APPROVED" } },
        },
      },
    },
  });

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <div className="mb-6 flex flex-col justify-between gap-4 border-b border-border/70 pb-5 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            Freelancer Workspace
          </h1>
          <p className="text-sm text-muted-foreground">
            Manage your public profile, direct client inquiries, proof-backed portfolio, and platform bio-code verifications.
          </p>
        </div>

        {profile?.username && (
          <Link
            href={`/u/${profile.username}`}
            className={cn(
              buttonVariants({ variant: "outline", size: "sm" }),
              "w-fit gap-1.5"
            )}
          >
            <span>View Public Profile (@{profile.username})</span>
            <ExternalLink className="size-3.5" />
          </Link>
        )}
      </div>

      <FreelancerDashboardNav
        newInquiries={profile?._count.inquiries ?? 0}
        verifiedCount={profile?._count.verifications ?? 0}
      />

      {children}
    </div>
  );
}
