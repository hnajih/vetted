import Link from "next/link";
import { ArrowUpRight, ShieldCheck, Video } from "lucide-react";
import type { Availability, Platform } from "@prisma/client";
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { VerifiedPlatformBadge } from "@/components/platform-badge";
import { cn } from "@/lib/utils";

export interface PublicFreelancerSummary {
  id: string;
  username: string;
  headline: string;
  bio: string;
  skills: string[];
  hourlyRate: number;
  availability: Availability;
  introVideoUrl: string | null;
  user: {
    name: string | null;
    image: string | null;
  };
  verifications: {
    id: string;
    platform: Platform;
  }[];
  verifiedProjectCount: number;
}

export function FreelancerCard({
  freelancer,
}: {
  freelancer: PublicFreelancerSummary;
}) {
  const displayName = freelancer.user.name || freelancer.username;
  const initials = displayName
    .split(" ")
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  // Deduplicate platform badges by platform type for clean card display
  const uniquePlatforms = Array.from(
    new Set(freelancer.verifications.map((v) => v.platform))
  );

  return (
    <Card className="group flex h-full flex-col justify-between border-border/80 bg-card transition-all hover:border-foreground/25 hover:shadow-sm">
      <CardHeader className="space-y-3 pb-3">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex size-11 shrink-0 items-center justify-center rounded-full border border-border bg-muted text-sm font-semibold text-foreground">
              {initials}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <Link
                  href={`/u/${freelancer.username}`}
                  className="truncate text-base font-semibold text-foreground hover:underline"
                >
                  {displayName}
                </Link>
              </div>
              <p className="truncate text-xs text-muted-foreground">
                @{freelancer.username}
              </p>
            </div>
          </div>

          <div className="shrink-0 text-right">
            <div className="text-base font-semibold tracking-tight text-foreground">
              ${freelancer.hourlyRate}
              <span className="text-xs font-normal text-muted-foreground">/hr</span>
            </div>
            <span
              className={cn(
                "mt-0.5 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium",
                freelancer.availability === "AVAILABLE"
                  ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                  : "bg-amber-500/10 text-amber-700 dark:text-amber-300"
              )}
            >
              <span
                className={cn(
                  "size-1.5 rounded-full",
                  freelancer.availability === "AVAILABLE"
                    ? "bg-emerald-500"
                    : "bg-amber-500"
                )}
              />
              {freelancer.availability === "AVAILABLE" ? "Available" : "Booked"}
            </span>
          </div>
        </div>

        <p className="line-clamp-2 text-sm font-medium leading-snug text-foreground/90">
          {freelancer.headline}
        </p>

        <div className="flex flex-wrap items-center gap-1.5">
          {uniquePlatforms.length > 0 ? (
            uniquePlatforms.map((platform) => (
              <VerifiedPlatformBadge
                key={platform}
                platform={platform}
                compact
              />
            ))
          ) : (
            <Badge variant="outline" className="text-[11px] text-muted-foreground">
              Verification Pending
            </Badge>
          )}

          {freelancer.verifiedProjectCount > 0 && (
            <span className="inline-flex items-center gap-1 rounded-full border border-border bg-muted/60 px-2 py-0.5 text-[11px] font-medium text-foreground/80">
              <ShieldCheck className="size-3 text-emerald-600 dark:text-emerald-400" />
              {freelancer.verifiedProjectCount} Verified{" "}
              {freelancer.verifiedProjectCount === 1 ? "Project" : "Projects"}
            </span>
          )}

          {freelancer.introVideoUrl && (
            <span className="inline-flex items-center gap-1 rounded-full border border-border bg-muted/40 px-2 py-0.5 text-[11px] text-muted-foreground">
              <Video className="size-3" />
              Intro
            </span>
          )}
        </div>
      </CardHeader>

      <CardContent className="space-y-3 pb-4">
        <p className="line-clamp-2 text-xs leading-relaxed text-muted-foreground">
          {freelancer.bio}
        </p>

        <div className="flex flex-wrap gap-1.5">
          {freelancer.skills.slice(0, 5).map((skill) => (
            <Badge
              key={skill}
              variant="secondary"
              className="rounded-md px-2 py-0.5 text-[11px] font-normal"
            >
              {skill}
            </Badge>
          ))}
          {freelancer.skills.length > 5 && (
            <Badge
              variant="outline"
              className="rounded-md px-1.5 py-0.5 text-[11px] font-normal text-muted-foreground"
            >
              +{freelancer.skills.length - 5}
            </Badge>
          )}
        </div>
      </CardContent>

      <CardFooter className="border-t border-border/60 pt-3">
        <Link
          href={`/u/${freelancer.username}`}
          className={cn(
            buttonVariants({ variant: "outline", size: "sm" }),
            "w-full justify-between group-hover:border-foreground/30"
          )}
        >
          <span>View Verified Profile</span>
          <ArrowUpRight className="size-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
        </Link>
      </CardFooter>
    </Card>
  );
}
