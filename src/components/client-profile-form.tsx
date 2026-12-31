"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Building2, Save, ShieldCheck } from "lucide-react";
import { upsertClientProfileAction } from "@/app/actions/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export function ClientProfileForm({
  initialData,
}: {
  initialData: {
    isOnboarded: boolean;
    name: string;
    companyName: string;
    websiteUrl: string;
    linkedinUrl: string;
  };
}) {
  const router = useRouter();
  const [isPending, startTransition] = React.useTransition();

  const [name, setName] = React.useState(initialData.name);
  const [companyName, setCompanyName] = React.useState(initialData.companyName);
  const [websiteUrl, setWebsiteUrl] = React.useState(initialData.websiteUrl);
  const [linkedinUrl, setLinkedinUrl] = React.useState(initialData.linkedinUrl);
  const [error, setError] = React.useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!websiteUrl.trim() && !linkedinUrl.trim()) {
      const msg =
        "Please provide at least a Company Website URL or a LinkedIn Profile URL.";
      setError(msg);
      toast.error(msg);
      return;
    }

    startTransition(async () => {
      const res = await upsertClientProfileAction({
        name,
        companyName,
        websiteUrl,
        linkedinUrl,
      });

      if (!res.ok) {
        setError(res.error);
        toast.error(res.error);
        return;
      }

      toast.success(res.message || "Client profile saved.");
      router.refresh();
    });
  };

  return (
    <Card className="border-border/80">
      <CardHeader className="border-b border-border/60 pb-4">
        <div className="flex items-center gap-2">
          <Building2 className="size-4 text-muted-foreground" />
          <CardTitle className="text-lg font-semibold">
            {initialData.isOnboarded
              ? "Verified Client Organization"
              : "Complete Client Onboarding"}
          </CardTitle>
        </div>
        <CardDescription>
          To protect freelancers from unverified outreach, Vetted requires at least one public company website or LinkedIn URL before sending direct inquiries.
        </CardDescription>
      </CardHeader>

      <CardContent className="pt-5">
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive">
              {error}
            </div>
          )}

          {!initialData.isOnboarded && (
            <div className="flex items-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/5 px-3 py-2.5 text-xs text-foreground">
              <ShieldCheck className="size-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
              <span>
                Finish this 20-second setup to unlock direct zero-fee inquiries across the entire directory.
              </span>
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="client-name">Your Name</Label>
              <Input
                id="client-name"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Alex Rivera"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="client-company">Company / Organization Name</Label>
              <Input
                id="client-company"
                required
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                placeholder="Acme Labs Inc."
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="client-website">
                Company Website URL{" "}
                <span className="text-xs text-muted-foreground">
                  (required if no LinkedIn)
                </span>
              </Label>
              <Input
                id="client-website"
                type="url"
                value={websiteUrl}
                onChange={(e) => setWebsiteUrl(e.target.value)}
                placeholder="https://acmelabs.com"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="client-linkedin">
                LinkedIn Profile or Company URL{" "}
                <span className="text-xs text-muted-foreground">
                  (required if no Website)
                </span>
              </Label>
              <Input
                id="client-linkedin"
                type="url"
                value={linkedinUrl}
                onChange={(e) => setLinkedinUrl(e.target.value)}
                placeholder="https://www.linkedin.com/in/your-profile"
              />
            </div>
          </div>

          <div className="flex justify-end pt-1">
            <Button type="submit" disabled={isPending} className="gap-1.5">
              <Save className="size-4" />
              <span>
                {isPending
                  ? "Saving..."
                  : initialData.isOnboarded
                    ? "Update Organization"
                    : "Complete Onboarding"}
              </span>
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
