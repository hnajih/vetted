import { notFound } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  ExternalLink,
  Layers,
  PlayCircle,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { getSafeVideoEmbedUrl } from "@/lib/video";
import {
  VerifiedPlatformBadge,
  VerifiedProjectBadge,
} from "@/components/platform-badge";
import { InquiryModal } from "@/components/inquiry-modal";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function PublicFreelancerProfilePage({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  const { username } = await params;

  // SECURITY: Strictly select ONLY public fields.
  // Never select user.email, user.passwordHash, or portfolioProjects.proofUrl!
  const profile = await prisma.freelancerProfile.findUnique({
    where: { username: username.toLowerCase() },
    select: {
      id: true,
      username: true,
      headline: true,
      bio: true,
      skills: true,
      hourlyRate: true,
      availability: true,
      introVideoUrl: true,
      user: {
        select: {
          name: true,
          image: true,
        },
      },
      verifications: {
        where: { status: "APPROVED" },
        orderBy: { reviewedAt: "desc" },
        select: {
          id: true,
          platform: true,
          profileUrl: true,
        },
      },
      portfolioProjects: {
        orderBy: [
          { verificationStatus: "asc" },
          { createdAt: "desc" },
        ],
        select: {
          id: true,
          title: true,
          problem: true,
          solution: true,
          outcome: true,
          liveUrl: true,
          thumbnailUrl: true,
          verificationStatus: true,
        },
      },
    },
  });

  if (!profile) {
    notFound();
  }

  // Sort VERIFIED portfolio projects first
  const sortedProjects = [...profile.portfolioProjects].sort((a, b) => {
    const score = (s: string) => (s === "VERIFIED" ? 0 : 1);
    return score(a.verificationStatus) - score(b.verificationStatus);
  });

  const session = await auth();
  let hasCompletedClientProfile = false;
  if (session?.user?.id && session.user.role === "CLIENT") {
    const clientProfile = await prisma.clientProfile.findUnique({
      where: { userId: session.user.id },
      select: { websiteUrl: true, linkedinUrl: true },
    });
    hasCompletedClientProfile = Boolean(
      clientProfile && (clientProfile.websiteUrl || clientProfile.linkedinUrl)
    );
  }

  const displayName = profile.user.name || profile.username;
  const initials = displayName
    .split(" ")
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const embedVideoUrl = getSafeVideoEmbedUrl(profile.introVideoUrl);

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-12">
      <div className="mb-6">
        <Link
          href="/explore"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="size-3.5" />
          <span>Back to Directory</span>
        </Link>
      </div>

      {/* Top Profile Header Card */}
      <div className="rounded-2xl border border-border/80 bg-card p-6 shadow-2xs sm:p-8">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-start">
          <div className="flex items-start gap-4">
            <div className="flex size-16 shrink-0 items-center justify-center rounded-2xl border border-border bg-muted text-xl font-semibold text-foreground">
              {initials}
            </div>
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
                  {displayName}
                </h1>
                <span
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium",
                    profile.availability === "AVAILABLE"
                      ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                      : "bg-amber-500/10 text-amber-700 dark:text-amber-300"
                  )}
                >
                  <span
                    className={cn(
                      "size-1.5 rounded-full",
                      profile.availability === "AVAILABLE"
                        ? "bg-emerald-500"
                        : "bg-amber-500"
                    )}
                  />
                  {profile.availability === "AVAILABLE"
                    ? "Available for Hire"
                    : "Currently Booked"}
                </span>
              </div>

              <p className="text-xs text-muted-foreground">@{profile.username}</p>

              <p className="max-w-2xl pt-1 text-base font-medium text-foreground/90">
                {profile.headline}
              </p>

              {/* Verified Platform Badges (ONLY APPROVED ones) */}
              {profile.verifications.length > 0 && (
                <div className="flex flex-wrap items-center gap-2 pt-2">
                  {profile.verifications.map((v) => (
                    <VerifiedPlatformBadge
                      key={v.id}
                      platform={v.platform}
                      profileUrl={v.profileUrl}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Rate & Direct Inquiry CTA */}
          <div className="flex shrink-0 flex-col items-stretch gap-3 rounded-xl border border-border/70 bg-muted/30 p-4 md:min-w-60 md:items-end">
            <div className="flex items-baseline justify-between gap-2 md:flex-col md:items-end">
              <span className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                Direct Hourly Rate
              </span>
              <div className="text-2xl font-semibold tracking-tight text-foreground">
                ${profile.hourlyRate}
                <span className="text-sm font-normal text-muted-foreground">
                  /hr
                </span>
              </div>
            </div>

            <InquiryModal
              freelancerId={profile.id}
              freelancerName={displayName}
              username={profile.username}
              hourlyRate={profile.hourlyRate}
              viewerRole={session?.user?.role}
              hasCompletedClientProfile={hasCompletedClientProfile}
            />

            <p className="text-center text-[11px] text-muted-foreground md:text-right">
              0% platform fee · Structured inquiry
            </p>
          </div>
        </div>

        <Separator className="my-6" />

        {/* Bio & Skills */}
        <div className="grid gap-8 md:grid-cols-3">
          <div className="space-y-2.5 md:col-span-2">
            <h2 className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
              About
            </h2>
            <p className="whitespace-pre-line text-sm leading-relaxed text-foreground/90">
              {profile.bio}
            </p>
          </div>

          <div className="space-y-2.5">
            <h2 className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
              Core Skills & Stack
            </h2>
            <div className="flex flex-wrap gap-1.5">
              {profile.skills.map((skill) => (
                <Badge
                  key={skill}
                  variant="secondary"
                  className="rounded-md px-2.5 py-1 text-xs font-normal"
                >
                  {skill}
                </Badge>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* 60-Second Intro Video (Loom / YouTube) */}
      {embedVideoUrl && (
        <section className="mt-8">
          <div className="mb-3 flex items-center gap-2">
            <PlayCircle className="size-4 text-muted-foreground" />
            <h2 className="text-lg font-semibold tracking-tight text-foreground">
              60-Second Video Introduction
            </h2>
          </div>
          <div className="overflow-hidden rounded-2xl border border-border/80 bg-black shadow-2xs">
            <div className="aspect-video w-full">
              <iframe
                src={embedVideoUrl}
                title={`${displayName} intro video`}
                className="h-full w-full border-0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>
          </div>
        </section>
      )}

      {/* Portfolio Projects */}
      <section className="mt-10">
        <div className="mb-5 flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
          <div>
            <div className="flex items-center gap-2">
              <Layers className="size-4 text-muted-foreground" />
              <h2 className="text-xl font-semibold tracking-tight text-foreground">
                Portfolio Case Studies
              </h2>
            </div>
            <p className="mt-1 text-sm text-muted-foreground">
              Projects marked with <strong className="text-foreground">Verified Project</strong> have had private source repos, Figma files, or walkthroughs reviewed by Vetted admins.
            </p>
          </div>
        </div>

        {sortedProjects.length > 0 ? (
          <div className="space-y-6">
            {sortedProjects.map((project) => {
              const isVerified = project.verificationStatus === "VERIFIED";
              return (
                <Card
                  key={project.id}
                  className={cn(
                    "overflow-hidden border-border/80",
                    isVerified &&
                      "border-emerald-500/35 ring-1 ring-emerald-500/15"
                  )}
                >
                  <div className="grid md:grid-cols-12">
                    {project.thumbnailUrl && (
                      <div className="relative min-h-48 bg-muted md:col-span-4">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={project.thumbnailUrl}
                          alt={project.title}
                          className="h-full w-full object-cover"
                        />
                      </div>
                    )}

                    <div
                      className={cn(
                        "flex flex-col justify-between",
                        project.thumbnailUrl ? "md:col-span-8" : "md:col-span-12"
                      )}
                    >
                      <CardHeader className="space-y-2.5 pb-3">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div className="space-y-1">
                            {isVerified ? (
                              <VerifiedProjectBadge />
                            ) : (
                              <Badge
                                variant="outline"
                                className="text-[11px] text-muted-foreground"
                              >
                                Self-Reported Case Study
                              </Badge>
                            )}
                            <CardTitle className="pt-1 text-lg font-semibold text-foreground">
                              {project.title}
                            </CardTitle>
                          </div>

                          {project.liveUrl && (
                            <a
                              href={project.liveUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 rounded-lg border border-border px-2.5 py-1 text-xs font-medium text-foreground transition-colors hover:bg-muted"
                            >
                              <span>Live Project</span>
                              <ExternalLink className="size-3" />
                            </a>
                          )}
                        </div>
                      </CardHeader>

                      <CardContent className="space-y-3.5 pt-0">
                        <div className="grid gap-3 sm:grid-cols-3">
                          <div className="rounded-lg border border-border/60 bg-muted/25 p-3">
                            <div className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                              Problem
                            </div>
                            <p className="mt-1 text-xs leading-relaxed text-foreground/90">
                              {project.problem}
                            </p>
                          </div>

                          <div className="rounded-lg border border-border/60 bg-muted/25 p-3">
                            <div className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                              Solution
                            </div>
                            <p className="mt-1 text-xs leading-relaxed text-foreground/90">
                              {project.solution}
                            </p>
                          </div>

                          <div className="rounded-lg border border-emerald-500/25 bg-emerald-500/5 p-3">
                            <div className="flex items-center gap-1 text-[11px] font-semibold tracking-wider text-emerald-700 uppercase dark:text-emerald-300">
                              <Sparkles className="size-3" />
                              <span>Outcome</span>
                            </div>
                            <p className="mt-1 text-xs leading-relaxed text-foreground/90">
                              {project.outcome}
                            </p>
                          </div>
                        </div>

                        {isVerified && (
                          <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                            <ShieldCheck className="size-3.5 text-emerald-600 dark:text-emerald-400" />
                            <span>
                              Private proof artifact inspected and verified by Vetted review team (kept confidential).
                            </span>
                          </div>
                        )}
                      </CardContent>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
            No portfolio case studies published yet.
          </div>
        )}
      </section>
    </div>
  );
}
