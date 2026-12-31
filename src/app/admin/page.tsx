import { redirect } from "next/navigation";
import { ShieldAlert } from "lucide-react";
import { auth, getDashboardPathForRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { AdminReviewQueue } from "@/components/admin-review-queue";
import { Badge } from "@/components/ui/badge";

export const dynamic = "force-dynamic";

export default async function AdminQueuePage() {
  const session = await auth();
  if (!session?.user?.id) {
    redirect("/login?callbackUrl=/admin");
  }

  if (session.user.role !== "ADMIN") {
    redirect(getDashboardPathForRole(session.user.role));
  }

  const [pendingPlatformsRaw, pendingPortfoliosRaw, approvedStats] =
    await Promise.all([
      prisma.verificationRequest.findMany({
        where: { status: "PENDING" },
        orderBy: { createdAt: "asc" },
        include: {
          freelancer: {
            select: {
              username: true,
              headline: true,
              user: { select: { name: true } },
            },
          },
        },
      }),
      prisma.portfolioProject.findMany({
        where: { verificationStatus: "PENDING" },
        orderBy: { createdAt: "asc" },
        include: {
          freelancer: {
            select: {
              username: true,
              headline: true,
              user: { select: { name: true } },
            },
          },
        },
      }),
      Promise.all([
        prisma.verificationRequest.count({ where: { status: "APPROVED" } }),
        prisma.portfolioProject.count({
          where: { verificationStatus: "VERIFIED" },
        }),
      ]),
    ]);

  const platformQueue = pendingPlatformsRaw.map((item) => ({
    id: item.id,
    platform: item.platform,
    profileUrl: item.profileUrl,
    verificationCode: item.verificationCode,
    createdAt: item.createdAt.toISOString(),
    freelancer: {
      username: item.freelancer.username,
      headline: item.freelancer.headline,
      name: item.freelancer.user.name,
    },
  }));

  const portfolioQueue = pendingPortfoliosRaw.map((proj) => ({
    id: proj.id,
    title: proj.title,
    problem: proj.problem,
    solution: proj.solution,
    outcome: proj.outcome,
    liveUrl: proj.liveUrl,
    proofUrl: proj.proofUrl,
    createdAt: proj.createdAt.toISOString(),
    freelancer: {
      username: proj.freelancer.username,
      headline: proj.freelancer.headline,
      name: proj.freelancer.user.name,
    },
  }));

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-10">
      <div className="mb-8 flex flex-col justify-between gap-4 border-b border-border/70 pb-5 sm:flex-row sm:items-end">
        <div>
          <div className="mb-2 flex items-center gap-2">
            <Badge variant="outline" className="gap-1">
              <ShieldAlert className="size-3 text-foreground" />
              ADMIN ONLY
            </Badge>
            <span className="text-xs text-muted-foreground">
              {approvedStats[0]} badges approved · {approvedStats[1]} projects verified
            </span>
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            Admin Verification Queue
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Manually inspect external bio verification codes and confidential project proof links before granting verified badges.
          </p>
        </div>
      </div>

      <AdminReviewQueue
        platformQueue={platformQueue}
        portfolioQueue={portfolioQueue}
      />
    </div>
  );
}
