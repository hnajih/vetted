import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { PortfolioManager } from "@/components/portfolio-manager";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function FreelancerPortfolioPage() {
  const session = await auth();
  if (!session?.user?.id) {
    redirect("/login");
  }

  const profile = await prisma.freelancerProfile.findUnique({
    where: { userId: session.user.id },
    include: {
      portfolioProjects: {
        orderBy: { createdAt: "desc" },
      },
    },
  });

  if (!profile) {
    return (
      <div className="rounded-xl border border-dashed border-border p-10 text-center">
        <h2 className="text-base font-semibold text-foreground">
          Complete Your Main Profile First
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Set up your username, headline, and hourly rate before adding portfolio projects.
        </p>
        <Link
          href="/dashboard/freelancer"
          className={cn(buttonVariants({ variant: "default", size: "sm" }), "mt-4")}
        >
          Go to Profile Setup
        </Link>
      </div>
    );
  }

  return <PortfolioManager projects={profile.portfolioProjects} />;
}
