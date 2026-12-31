"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Save, Video } from "lucide-react";
import type { Availability } from "@prisma/client";
import {
  toggleAvailabilityAction,
  upsertFreelancerProfileAction,
} from "@/app/actions/freelancer";
import { getSafeVideoEmbedUrl } from "@/lib/video";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export function FreelancerProfileForm({
  initialData,
}: {
  initialData: {
    hasProfile: boolean;
    name: string;
    username: string;
    headline: string;
    bio: string;
    skills: string[];
    hourlyRate: number;
    availability: Availability;
    introVideoUrl: string;
  };
}) {
  const router = useRouter();
  const [isPending, startTransition] = React.useTransition();
  const [isToggling, startToggle] = React.useTransition();

  const [name, setName] = React.useState(initialData.name);
  const [username, setUsername] = React.useState(initialData.username);
  const [headline, setHeadline] = React.useState(initialData.headline);
  const [bio, setBio] = React.useState(initialData.bio);
  const [skillsInput, setSkillsInput] = React.useState(
    initialData.skills.join(", ")
  );
  const [hourlyRate, setHourlyRate] = React.useState(
    String(initialData.hourlyRate)
  );
  const [availability, setAvailability] = React.useState<Availability>(
    initialData.availability
  );
  const [introVideoUrl, setIntroVideoUrl] = React.useState(
    initialData.introVideoUrl
  );
  const [error, setError] = React.useState<string | null>(null);

  const previewEmbedUrl = getSafeVideoEmbedUrl(introVideoUrl);

  const handleQuickToggle = (checked: boolean) => {
    const nextStatus: Availability = checked ? "AVAILABLE" : "BOOKED";
    setAvailability(nextStatus);

    if (!initialData.hasProfile) return;

    startToggle(async () => {
      const res = await toggleAvailabilityAction(nextStatus);
      if (!res.ok) {
        toast.error(res.error);
        setAvailability(checked ? "BOOKED" : "AVAILABLE");
        return;
      }
      toast.success(res.message);
      router.refresh();
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    startTransition(async () => {
      const res = await upsertFreelancerProfileAction({
        name,
        username,
        headline,
        bio,
        skillsInput,
        hourlyRate,
        availability,
        introVideoUrl,
      });

      if (!res.ok) {
        setError(res.error);
        toast.error(res.error);
        return;
      }

      toast.success(res.message || "Profile saved.");
      router.refresh();
    });
  };

  return (
    <Card className="border-border/80">
      <CardHeader className="flex flex-col justify-between gap-4 border-b border-border/60 pb-4 sm:flex-row sm:items-center">
        <div>
          <CardTitle className="text-lg font-semibold">
            Public Profile & Intro Video
          </CardTitle>
          <CardDescription>
            Configure how verified clients discover you on{" "}
            <code className="rounded bg-muted px-1 py-0.5 text-xs">
              /u/{username || "your-handle"}
            </code>
          </CardDescription>
        </div>

        {/* Live Availability Toggle */}
        <div className="flex items-center gap-2.5 rounded-xl border border-border/80 bg-muted/30 px-3.5 py-2">
          <Switch
            id="availability-switch"
            disabled={isToggling}
            checked={availability === "AVAILABLE"}
            onCheckedChange={handleQuickToggle}
          />
          <Label
            htmlFor="availability-switch"
            className="cursor-pointer text-xs font-medium"
          >
            {availability === "AVAILABLE"
              ? "Available for Hire"
              : "Currently Booked"}
          </Label>
        </div>
      </CardHeader>

      <CardContent className="pt-5">
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive">
              {error}
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="fp-name">Full Name</Label>
              <Input
                id="fp-name"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Elena Rostova"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="fp-username">Username Slug</Label>
              <Input
                id="fp-username"
                required
                value={username}
                onChange={(e) =>
                  setUsername(
                    e.target.value
                      .toLowerCase()
                      .replace(/[^a-z0-9-]/g, "-")
                      .replace(/-+/g, "-")
                  )
                }
                placeholder="elena-rostova"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="fp-rate">Hourly Rate ($ USD/hr)</Label>
              <Input
                id="fp-rate"
                type="number"
                min={10}
                max={2000}
                required
                value={hourlyRate}
                onChange={(e) => setHourlyRate(e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="fp-headline">Headline</Label>
            <Input
              id="fp-headline"
              required
              minLength={10}
              maxLength={140}
              value={headline}
              onChange={(e) => setHeadline(e.target.value)}
              placeholder="Principal Full-Stack Next.js & AI Systems Engineer"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="fp-skills">Skills (comma-separated)</Label>
            <Input
              id="fp-skills"
              required
              value={skillsInput}
              onChange={(e) => setSkillsInput(e.target.value)}
              placeholder="Next.js, TypeScript, PostgreSQL, Prisma, Tailwind CSS"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="fp-bio">Bio & Direct Engagement Summary</Label>
            <Textarea
              id="fp-bio"
              rows={4}
              required
              minLength={30}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Share your background, key outcomes delivered, and ideal client engagements..."
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="fp-video" className="flex items-center gap-1.5">
              <Video className="size-3.5 text-muted-foreground" />
              <span>60-Second Intro Video URL (Loom or YouTube)</span>
            </Label>
            <Input
              id="fp-video"
              type="url"
              value={introVideoUrl}
              onChange={(e) => setIntroVideoUrl(e.target.value)}
              placeholder="https://www.loom.com/share/... or https://www.youtube.com/watch?v=..."
            />
            {previewEmbedUrl && (
              <div className="mt-2 overflow-hidden rounded-xl border border-border/80 bg-black">
                <div className="aspect-video max-h-64 w-full">
                  <iframe
                    src={previewEmbedUrl}
                    title="Intro video preview"
                    className="h-full w-full border-0"
                    allowFullScreen
                  />
                </div>
              </div>
            )}
          </div>

          <div className="flex justify-end pt-2">
            <Button type="submit" disabled={isPending} className="gap-1.5">
              <Save className="size-4" />
              <span>{isPending ? "Saving..." : "Save Profile"}</span>
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
