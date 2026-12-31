"use client";

import * as React from "react";
import { useRouter, usePathname } from "next/navigation";
import { RotateCcw, Search, SlidersHorizontal } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";

export interface ExploreFilterValues {
  q: string;
  skill: string;
  minRate: string;
  maxRate: string;
  availability: string;
  platform: string;
  showAll: boolean;
}

export function ExploreFilters({
  initialFilters,
  availableSkills,
}: {
  initialFilters: ExploreFilterValues;
  availableSkills: string[];
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [isPending, startTransition] = React.useTransition();

  const [q, setQ] = React.useState(initialFilters.q);
  const [skill, setSkill] = React.useState(initialFilters.skill);
  const [minRate, setMinRate] = React.useState(initialFilters.minRate);
  const [maxRate, setMaxRate] = React.useState(initialFilters.maxRate);
  const [availability, setAvailability] = React.useState(
    initialFilters.availability
  );
  const [platform, setPlatform] = React.useState(initialFilters.platform);
  const [showAll, setShowAll] = React.useState(initialFilters.showAll);

  // Sync state if URL changes externally
  React.useEffect(() => {
    setQ(initialFilters.q);
    setSkill(initialFilters.skill);
    setMinRate(initialFilters.minRate);
    setMaxRate(initialFilters.maxRate);
    setAvailability(initialFilters.availability);
    setPlatform(initialFilters.platform);
    setShowAll(initialFilters.showAll);
  }, [initialFilters]);

  const applyParams = React.useCallback(
    (overrides?: Partial<ExploreFilterValues>) => {
      const next = {
        q,
        skill,
        minRate,
        maxRate,
        availability,
        platform,
        showAll,
        ...overrides,
      };

      const params = new URLSearchParams();
      if (next.q.trim()) params.set("q", next.q.trim());
      if (next.skill && next.skill !== "ALL") params.set("skill", next.skill);
      if (next.minRate.trim()) params.set("minRate", next.minRate.trim());
      if (next.maxRate.trim()) params.set("maxRate", next.maxRate.trim());
      if (next.availability && next.availability !== "ALL") {
        params.set("availability", next.availability);
      }
      if (next.platform && next.platform !== "ALL") {
        params.set("platform", next.platform);
      }
      if (next.showAll) {
        params.set("showAll", "true");
      }

      const qs = params.toString();
      startTransition(() => {
        router.push(qs ? `${pathname}?${qs}` : pathname);
      });
    },
    [
      q,
      skill,
      minRate,
      maxRate,
      availability,
      platform,
      showAll,
      pathname,
      router,
    ]
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    applyParams();
  };

  const handleReset = () => {
    setQ("");
    setSkill("ALL");
    setMinRate("");
    setMaxRate("");
    setAvailability("ALL");
    setPlatform("ALL");
    setShowAll(false);
    startTransition(() => {
      router.push(pathname);
    });
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-xl border border-border/80 bg-card p-4 shadow-2xs sm:p-5"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-border/60 pb-3.5">
        <div className="flex items-center gap-2 text-sm font-medium text-foreground">
          <SlidersHorizontal className="size-4 text-muted-foreground" />
          <span>Filter Directory</span>
        </div>

        <div className="flex items-center gap-2.5">
          <Switch
            id="show-all-toggle"
            checked={showAll}
            onCheckedChange={(checked) => {
              const val = Boolean(checked);
              setShowAll(val);
              applyParams({ showAll: val });
            }}
          />
          <Label
            htmlFor="show-all-toggle"
            className="cursor-pointer text-xs font-medium text-muted-foreground"
          >
            Include unverified profiles (testing)
          </Label>
        </div>
      </div>

      <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-6">
        {/* Search Query */}
        <div className="space-y-1.5 sm:col-span-2">
          <Label htmlFor="filter-q" className="text-xs text-muted-foreground">
            Keyword or Name
          </Label>
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              id="filter-q"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search skills, bio, headline..."
              className="pl-8"
            />
          </div>
        </div>

        {/* Skill Dropdown */}
        <div className="space-y-1.5">
          <Label htmlFor="filter-skill" className="text-xs text-muted-foreground">
            Skill
          </Label>
          <select
            id="filter-skill"
            value={skill}
            onChange={(e) => {
              setSkill(e.target.value);
              applyParams({ skill: e.target.value });
            }}
            className="flex h-8 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm text-foreground outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30"
          >
            <option value="ALL" className="bg-popover text-popover-foreground">
              All Skills
            </option>
            {availableSkills.map((s) => (
              <option
                key={s}
                value={s}
                className="bg-popover text-popover-foreground"
              >
                {s}
              </option>
            ))}
          </select>
        </div>

        {/* Platform Badge Dropdown */}
        <div className="space-y-1.5">
          <Label
            htmlFor="filter-platform"
            className="text-xs text-muted-foreground"
          >
            Verified Badge
          </Label>
          <select
            id="filter-platform"
            value={platform}
            onChange={(e) => {
              setPlatform(e.target.value);
              applyParams({ platform: e.target.value });
            }}
            className="flex h-8 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm text-foreground outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30"
          >
            <option value="ALL" className="bg-popover text-popover-foreground">
              Any Platform
            </option>
            <option value="UPWORK" className="bg-popover text-popover-foreground">
              Upwork Verified
            </option>
            <option value="FIVERR" className="bg-popover text-popover-foreground">
              Fiverr Verified
            </option>
            <option value="OTHER" className="bg-popover text-popover-foreground">
              Other Platform
            </option>
          </select>
        </div>

        {/* Availability Dropdown */}
        <div className="space-y-1.5">
          <Label
            htmlFor="filter-availability"
            className="text-xs text-muted-foreground"
          >
            Availability
          </Label>
          <select
            id="filter-availability"
            value={availability}
            onChange={(e) => {
              setAvailability(e.target.value);
              applyParams({ availability: e.target.value });
            }}
            className="flex h-8 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm text-foreground outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30"
          >
            <option value="ALL" className="bg-popover text-popover-foreground">
              Any Status
            </option>
            <option
              value="AVAILABLE"
              className="bg-popover text-popover-foreground"
            >
              Available Now
            </option>
            <option value="BOOKED" className="bg-popover text-popover-foreground">
              Booked
            </option>
          </select>
        </div>

        {/* Hourly Rate Range */}
        <div className="space-y-1.5">
          <Label className="text-xs text-muted-foreground">
            Hourly Rate ($/hr)
          </Label>
          <div className="flex items-center gap-1.5">
            <Input
              type="number"
              min={0}
              aria-label="Minimum hourly rate"
              placeholder="Min"
              value={minRate}
              onChange={(e) => setMinRate(e.target.value)}
            />
            <span className="text-xs text-muted-foreground">–</span>
            <Input
              type="number"
              min={0}
              aria-label="Maximum hourly rate"
              placeholder="Max"
              value={maxRate}
              onChange={(e) => setMaxRate(e.target.value)}
            />
          </div>
        </div>
      </div>

      <div className="mt-4 flex items-center justify-end gap-2">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={handleReset}
          disabled={isPending}
          className="text-muted-foreground"
        >
          <RotateCcw className="mr-1 size-3.5" />
          Reset
        </Button>
        <Button type="submit" size="sm" disabled={isPending}>
          {isPending ? "Filtering..." : "Apply Filters"}
        </Button>
      </div>
    </form>
  );
}
