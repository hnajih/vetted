import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  CheckCircle2,
  FileCheck2,
  Handshake,
  Search,
  ShieldCheck,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import { buttonVariants, Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { FreelancerCard } from "@/components/freelancer-card";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const featuredRaw = await prisma.freelancerProfile.findMany({
    where: {
      verifications: {
        some: { status: "APPROVED" },
      },
    },
    orderBy: { createdAt: "asc" },
    take: 3,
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
  });

  const featuredFreelancers = featuredRaw.map((f) => ({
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
    <div className="flex flex-col">
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-border/60 bg-gradient-to-b from-muted/40 via-background to-background">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
          <div className="mx-auto max-w-3xl text-center">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-border bg-background/80 px-3.5 py-1 text-xs font-medium text-muted-foreground shadow-2xs">
              <ShieldCheck className="size-3.5 text-emerald-600 dark:text-emerald-400" />
              <span>Bio-Code Verified Reputation · Proof-Backed Work · 0% Commission</span>
            </div>

            <h1 className="text-4xl font-semibold tracking-tight text-balance text-foreground sm:text-5xl md:text-6xl">
              Hire vetted independent talent.{" "}
              <span className="text-muted-foreground">Zero platform fees.</span>
            </h1>

            <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
              Every freelancer on Vetted proves ownership of their established Upwork or Fiverr track record and submits private architectural walkthroughs for admin project verification—so you hire directly without a 20% marketplace tax.
            </p>

            {/* Quick Search Bar */}
            <form
              action="/explore"
              method="GET"
              className="mx-auto mt-8 flex max-w-xl flex-col gap-2 sm:flex-row"
            >
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  name="q"
                  placeholder="Search by skill, role, or stack (e.g. Next.js, Design Systems, AWS)..."
                  className="h-10 pl-9 text-sm"
                />
              </div>
              <Button type="submit" size="lg" className="h-10 px-5">
                <span>Search Directory</span>
                <ArrowRight className="ml-1.5 size-4" />
              </Button>
            </form>

            <div className="mt-4 flex flex-wrap items-center justify-center gap-2 text-xs text-muted-foreground">
              <span>Popular:</span>
              {["Next.js", "TypeScript", "Product Design", "PostgreSQL", "Figma"].map(
                (skill) => (
                  <Link
                    key={skill}
                    href={`/explore?skill=${encodeURIComponent(skill)}`}
                    className="rounded-md border border-border/70 bg-muted/40 px-2 py-0.5 transition-colors hover:border-foreground/30 hover:text-foreground"
                  >
                    {skill}
                  </Link>
                )
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Trust Pillars */}
      <section className="border-b border-border/60 py-14 sm:py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="grid gap-6 md:grid-cols-3">
            <div className="rounded-xl border border-border/80 bg-card p-6">
              <div className="mb-3 flex size-9 items-center justify-center rounded-lg border border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                <BadgeCheck className="size-4.5" />
              </div>
              <h2 className="text-base font-semibold text-foreground">
                1. Bio-Code Identity Proof
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                Freelancers verify ownership of their Upwork or Fiverr profiles by placing a unique{" "}
                <code className="rounded bg-muted px-1 py-0.5 font-mono text-xs text-foreground">
                  VERIFY-XXXX
                </code>{" "}
                challenge code in their bio, reviewed manually by our team.
              </p>
            </div>

            <div className="rounded-xl border border-border/80 bg-card p-6">
              <div className="mb-3 flex size-9 items-center justify-center rounded-lg border border-blue-500/30 bg-blue-500/10 text-blue-600 dark:text-blue-400">
                <FileCheck2 className="size-4.5" />
              </div>
              <h2 className="text-base font-semibold text-foreground">
                2. Proof-Backed Case Studies
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                Portfolio projects earn a{" "}
                <span className="font-medium text-foreground">Verified Project</span>{" "}
                badge only after admins inspect private Loom walkthroughs, GitHub repositories, or Figma source files—never leaked publicly.
              </p>
            </div>

            <div className="rounded-xl border border-border/80 bg-card p-6">
              <div className="mb-3 flex size-9 items-center justify-center rounded-lg border border-foreground/20 bg-muted text-foreground">
                <Handshake className="size-4.5" />
              </div>
              <h2 className="text-base font-semibold text-foreground">
                3. Direct, Zero-Fee Hiring
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                Verified clients send structured scope, budget, and timeline inquiries directly to talent. No escrow lock-in, no 15–20% platform cut, and zero spam exposure.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Verified Talent */}
      <section className="py-14 sm:py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <Badge variant="outline" className="mb-2">
                Verified Directory
              </Badge>
              <h2 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
                Recently verified independent specialists
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Pre-vetted engineers, designers, and architects ready for direct engagements.
              </p>
            </div>

            <Link
              href="/explore"
              className={cn(
                buttonVariants({ variant: "outline", size: "sm" }),
                "w-fit gap-1.5"
              )}
            >
              <span>Browse full directory</span>
              <ArrowRight className="size-3.5" />
            </Link>
          </div>

          {featuredFreelancers.length > 0 ? (
            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {featuredFreelancers.map((freelancer) => (
                <FreelancerCard key={freelancer.id} freelancer={freelancer} />
              ))}
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
              No verified freelancers yet. Explore all profiles or sign up to get verified.
            </div>
          )}
        </div>
      </section>

      {/* CTA Banner */}
      <section className="border-t border-border/60 bg-muted/30 py-14">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-6 px-4 text-center sm:px-6 md:flex-row md:text-left">
          <div className="max-w-xl space-y-2">
            <h2 className="text-2xl font-semibold tracking-tight text-foreground">
              Ready to work without marketplace middlemen?
            </h2>
            <p className="text-sm text-muted-foreground">
              Bring your hard-earned reputation onto a clean, shareable public profile—or onboard your company in 30 seconds to hire directly.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/signup?role=FREELANCER"
              className={cn(buttonVariants({ variant: "default", size: "lg" }))}
            >
              <CheckCircle2 className="mr-1.5 size-4" />
              Get Verified as Talent
            </Link>
            <Link
              href="/signup?role=CLIENT"
              className={cn(buttonVariants({ variant: "outline", size: "lg" }))}
            >
              Hire Talent Directly
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
