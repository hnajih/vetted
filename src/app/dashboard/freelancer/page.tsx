import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { FreelancerProfileForm } from "@/components/freelancer-profile-form";
import { FreelancerInquiriesList } from "@/components/freelancer-inquiries-list";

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
      freelancerProfile: {
        include: {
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
      },
    },
  });

  const fp = user?.freelancerProfile;
  const defaultSlug = (user?.name || "freelancer")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

  const inquiries = (fp?.inquiries ?? []).map((inq) => ({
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

  return (
    <div className="space-y-8">
      <FreelancerProfileForm
        initialData={{
          hasProfile: Boolean(fp),
          name: user?.name || "",
          username: fp?.username || defaultSlug,
          headline: fp?.headline || "",
          bio: fp?.bio || "",
          skills: fp?.skills || [],
          hourlyRate: fp?.hourlyRate ?? 100,
          availability: fp?.availability ?? "AVAILABLE",
          introVideoUrl: fp?.introVideoUrl || "",
        }}
      />

      <FreelancerInquiriesList inquiries={inquiries} />
    </div>
  );
}
