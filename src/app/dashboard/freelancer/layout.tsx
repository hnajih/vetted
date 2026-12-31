import Link from "next/link";
import { redirect } from "next/navigation";
import {
  BadgeCheck,
  ExternalLink,
  FolderKanban,
  UserCog,
} from "lucide-react";
import { auth, getDashboardPathForRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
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
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            Freelancer Workspace
          </h1>
          <p className="text-sm text-muted-foreground">
            Manage your public profile, proof-backed portfolio, platform bio-code verifications, and direct client inquiries.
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

      {/* Sub-navigation */}
      <nav className="mb-8 flex flex-wrap items-center gap-2">
        <Link
          href="/dashboard/freelancer"
          className={cn(
            buttonVariants({ variant: "outline", size: "sm" }),
            "gap-1.5"
          )}
        >
          <UserCog className="size-4" />
          <span>Profile & Inquiries</span>
          {profile && profile._count.inquiries > 0 && (
            <span className="ml-1 rounded-full bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700 dark:text-emerald-300">
              {profile._count.inquiries} new
            </span>
          )}
        </Link>

        <Link
          href="/dashboard/freelancer/portfolio"
          className={cn(
            buttonVariants({ variant: "outline", size: "sm" }),
            "gap-1.5"
          )}
        >
          <FolderKanban className="size-4" />
          <span>Portfolio & Proof Verification</span>
        </Link>

        <Link
          href="/dashboard/freelancer/verify"
          className={cn(
            buttonVariants({ variant: "outline", size: "sm" }),
            "gap-1.5"
          )}
        >
          <BadgeCheck className="size-4" />
          <span>Bio-Code Verification</span>
          {profile && (
            <span className="ml-1 rounded-full bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
              {profile._count.verifications} verified
            </span>
          )}
        </Link>
      </nav>

      {children}
    </div>
  );
}
