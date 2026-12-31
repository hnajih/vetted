import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, Inbox } from "lucide-react";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { FreelancerInquiriesList } from "@/components/freelancer-inquiries-list";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function FreelancerInquiriesPage() {
  const session = await auth();
  if (!session?.user?.id) {
    redirect("/login?callbackUrl=/dashboard/freelancer/inquiries");
  }

  const profile = await prisma.freelancerProfile.findUnique({
    where: { userId: session.user.id },
    select: {
      id: true,
      inquiries: {
        orderBy: { createdAt: "desc" },
        include: {
          client: {
            select: {
              companyName: true,
              websiteUrl: true,
              linkedinUrl: true,
              user: {
                select: { name: true },
              },
            },
          },
        },
      },
    },
  });

  if (!profile) {
    return (
      <div className="rounded-xl border border-dashed border-border p-10 text-center">
        <Inbox className="mx-auto mb-3 size-8 text-muted-foreground" />
        <h2 className="text-lg font-semibold text-foreground">
          Complete your profile to receive inquiries
        </h2>
        <p className="mx-auto mt-1 max-w-md text-sm text-muted-foreground">
          Set up your public freelancer profile first so verified clients can discover you and send direct, 0%-fee project inquiries.
        </p>
        <Link
          href="/dashboard/freelancer"
          className={cn(
            buttonVariants({ variant: "default", size: "sm" }),
            "mt-4 gap-1.5"
          )}
        >
          <span>Go to Profile</span>
          <ArrowRight className="size-3.5" />
        </Link>
      </div>
    );
  }

  const inquiries = profile.inquiries.map((inq) => ({
    id: inq.id,
    budgetRange: inq.budgetRange,
    timeline: inq.timeline,
    scope: inq.scope,
    status: inq.status,
    createdAt: inq.createdAt.toISOString(),
    client: {
      companyName: inq.client.companyName,
      websiteUrl: inq.client.websiteUrl,
      linkedinUrl: inq.client.linkedinUrl,
      contactName: inq.client.user.name,
    },
  }));

  return <FreelancerInquiriesList inquiries={inquiries} />;
}
