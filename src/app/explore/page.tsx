import type { Availability, Platform, Prisma } from "@prisma/client";
import { ShieldCheck, Users } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { ExploreFilters } from "@/components/explore-filters";
import { FreelancerCard } from "@/components/freelancer-card";
import { Badge } from "@/components/ui/badge";

export const dynamic = "force-dynamic";

interface ExploreSearchParams {
  q?: string;
  skill?: string;
  minRate?: string;
  maxRate?: string;
  availability?: string;
  platform?: string;
  showAll?: string;
}

export default async function ExplorePage({
  searchParams,
}: {
  searchParams: Promise<ExploreSearchParams>;
}) {
  const sp = await searchParams;

  const q = (sp.q ?? "").trim();
  const skill = (sp.skill ?? "ALL").trim();
  const minRateStr = (sp.minRate ?? "").trim();
  const maxRateStr = (sp.maxRate ?? "").trim();
  const availability = (sp.availability ?? "ALL").trim();
  const platform = (sp.platform ?? "ALL").trim();
  const showAll = sp.showAll === "true";

  const minRateNum = minRateStr ? Number.parseInt(minRateStr, 10) : Number.NaN;
  const maxRateNum = maxRateStr ? Number.parseInt(maxRateStr, 10) : Number.NaN;

  const andConditions: Prisma.FreelancerProfileWhereInput[] = [];

  // Default behavior: only show freelancers with at least one APPROVED platform verification
  if (!showAll) {
    andConditions.push({
      verifications: {
        some: { status: "APPROVED" },
      },
    });
  }

  // Filter by specific verified platform badge
  if (
    platform === "UPWORK" ||
    platform === "FIVERR" ||
    platform === "OTHER"
  ) {
    andConditions.push({
      verifications: {
        some: {
          platform: platform as Platform,
          status: "APPROVED",
        },
      },
    });
  }

  // Filter by availability
  if (availability === "AVAILABLE" || availability === "BOOKED") {
    andConditions.push({
      availability: availability as Availability,
    });
  }

  // Filter by exact skill tag (or case-insensitive match via skills list)
  if (skill && skill !== "ALL") {
    andConditions.push({
      skills: {
        has: skill,
      },
    });
  }

  // Filter by hourly rate bounds
  if (!Number.isNaN(minRateNum) && minRateNum >= 0) {
    andConditions.push({
      hourlyRate: { gte: minRateNum },
    });
  }
  if (!Number.isNaN(maxRateNum) && maxRateNum >= 0) {
    andConditions.push({
      hourlyRate: { lte: maxRateNum },
    });
  }

  // Keyword search across name, username, headline, bio, or matching skill
  if (q) {
    andConditions.push({
      OR: [
        { username: { contains: q, mode: "insensitive" } },
        { headline: { contains: q, mode: "insensitive" } },
        { bio: { contains: q, mode: "insensitive" } },
        { user: { name: { contains: q, mode: "insensitive" } } },
      ],
    });
  }

  const where: Prisma.FreelancerProfileWhereInput =
    andConditions.length > 0 ? { AND: andConditions } : {};

  const [freelancersRaw, allSkillRows] = await Promise.all([
    prisma.freelancerProfile.findMany({
      where,
      orderBy: [{ availability: "asc" }, { hourlyRate: "asc" }],
      select: {
        id: true,
        username: true,
        headline: true,
        bio: true,
        skills: true,
        hourlyRate: true,
        availability: true,
        introVideoUrl: true,
        avatarUrl: true,
        user: {
          select: {
            name: true,
            image: true,
          },
        },
        verifications: {
          where: { status: "APPROVED" },
          select: {
            id: true,
            platform: true,
          },
        },
        _count: {
          select: {
            portfolioProjects: {
              where: { verificationStatus: "VERIFIED" },
            },
          },
        },
      },
    }),
    prisma.freelancerProfile.findMany({
      select: { skills: true },
    }),
  ]);

  // If q matches a skill case-insensitively when OR didn't catch exact substring in bio/headline,
  // also check skills array so searching e.g. "Prisma" or "SOC2" always matches cleanly.
  let finalFreelancers = freelancersRaw;
  if (q) {
    const extraSkillMatches = await prisma.freelancerProfile.findMany({
      where: {
        AND: [
          ...andConditions.slice(0, -1), // all non-keyword filters
        ],
      },
      select: {
        id: true,
        username: true,
        headline: true,
        bio: true,
        skills: true,
        hourlyRate: true,
        availability: true,
        introVideoUrl: true,
        avatarUrl: true,
        user: { select: { name: true, image: true } },
        verifications: {
          where: { status: "APPROVED" },
          select: { id: true, platform: true },
        },
        _count: {
          select: {
            portfolioProjects: { where: { verificationStatus: "VERIFIED" } },
          },
        },
      },
    });

    const qLower = q.toLowerCase();
    const existingIds = new Set(finalFreelancers.map((f) => f.id));
    for (const candidate of extraSkillMatches) {
      if (
        !existingIds.has(candidate.id) &&
        candidate.skills.some((s) => s.toLowerCase().includes(qLower))
      ) {
        finalFreelancers.push(candidate);
      }
    }
  }

  const availableSkills = Array.from(
    new Set(allSkillRows.flatMap((r) => r.skills))
  ).sort((a, b) => a.localeCompare(b));

  const freelancers = finalFreelancers.map((f) => ({
    id: f.id,
    username: f.username,
    headline: f.headline,
    bio: f.bio,
    skills: f.skills,
    hourlyRate: f.hourlyRate,
    availability: f.availability,
    introVideoUrl: f.introVideoUrl,
    avatarUrl: f.avatarUrl,
    user: f.user,
    verifications: f.verifications,
    verifiedProjectCount: f._count.portfolioProjects,
  }));

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-12">
      <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <div className="mb-2 flex items-center gap-2">
            <Badge variant="outline" className="gap-1">
              <ShieldCheck className="size-3 text-emerald-600 dark:text-emerald-400" />
              {showAll ? "Testing View: All Profiles" : "Verified Talent Only"}
            </Badge>
            <span className="text-xs text-muted-foreground">
              {freelancers.length}{" "}
              {freelancers.length === 1 ? "specialist" : "specialists"} found
            </span>
          </div>
          <h1 className="text-3xl font-semibold tracking-tight text-foreground">
            Explore Vetted Talent
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Filter independent specialists by verified platform track record, hourly rate, skill, and live availability.
          </p>
        </div>
      </div>

      <ExploreFilters
        initialFilters={{
          q,
          skill,
          minRate: minRateStr,
          maxRate: maxRateStr,
          availability,
          platform,
          showAll,
        }}
        availableSkills={availableSkills}
      />

      {freelancers.length > 0 ? (
        <div className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {freelancers.map((freelancer) => (
            <FreelancerCard key={freelancer.id} freelancer={freelancer} />
          ))}
        </div>
      ) : (
        <div className="mt-8 flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-muted/20 px-6 py-16 text-center">
          <Users className="mb-3 size-8 text-muted-foreground" />
          <h2 className="text-base font-semibold text-foreground">
            No matching freelancers found
          </h2>
          <p className="mt-1 max-w-md text-sm text-muted-foreground">
            Try broadening your hourly rate range, clearing skill filters, or toggling &ldquo;Include unverified profiles&rdquo; above during testing.
          </p>
        </div>
      )}
    </div>
  );
}
