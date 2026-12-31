"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  AlertCircle,
  Check,
  Clock,
  Copy,
  ExternalLink,
  KeySquare,
  Send,
} from "lucide-react";
import type { Platform, VerificationStatus } from "@prisma/client";
import {
  generateBioVerificationCodeAction,
  submitVerificationRequestAction,
} from "@/app/actions/freelancer";
import { VerifiedPlatformBadge } from "@/components/platform-badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export interface VerificationRequestDto {
  id: string;
  platform: Platform;
  profileUrl: string;
  verificationCode: string;
  status: VerificationStatus;
  rejectionReason: string | null;
  createdAt: string;
  reviewedAt: string | null;
}

export function BioVerifyWizard({
  requests,
}: {
  requests: VerificationRequestDto[];
}) {
  const router = useRouter();
  const [isGenerating, startGenerate] = React.useTransition();
  const [isSubmitting, startSubmit] = React.useTransition();

  const [platform, setPlatform] = React.useState<Platform>("UPWORK");
  const [profileUrl, setProfileUrl] = React.useState("");
  const [generatedCode, setGeneratedCode] = React.useState<string | null>(null);
  const [copied, setCopied] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const handleGenerateCode = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    try {
      const parsed = new URL(profileUrl.trim());
      if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
        setError("Enter a valid https:// profile URL.");
        return;
      }
    } catch {
      setError("Enter a valid https:// profile URL.");
      return;
    }

    startGenerate(async () => {
      const res = await generateBioVerificationCodeAction();
      if (!res.ok || !res.data) {
        setError(!res.ok ? res.error : "Failed to generate code");
        return;
      }
      setGeneratedCode(res.data.code);
      toast.success(`Generated challenge code ${res.data.code}`);
    });
  };

  const handleCopy = async () => {
    if (!generatedCode) return;
    await navigator.clipboard.writeText(generatedCode);
    setCopied(true);
    toast.success("Verification code copied to clipboard.");
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSubmitForReview = () => {
    if (!generatedCode) return;
    setError(null);

    startSubmit(async () => {
      const res = await submitVerificationRequestAction({
        platform,
        profileUrl,
        verificationCode: generatedCode,
      });

      if (!res.ok) {
        setError(res.error);
        toast.error(res.error);
        return;
      }

      toast.success(res.message);
      setGeneratedCode(null);
      setProfileUrl("");
      router.refresh();
    });
  };

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      {/* Step-by-Step Bio-Code Challenge */}
      <Card className="border-border/80 lg:col-span-6">
        <CardHeader className="border-b border-border/60 pb-4">
          <CardTitle className="text-lg font-semibold">
            Verify External Platform Reputation
          </CardTitle>
          <CardDescription>
            Prove ownership of your Upwork or Fiverr profile using a temporary bio-code challenge. Freelancers need at least one approved badge to appear in the default directory.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4 pt-5">
          {error && (
            <div className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive">
              {error}
            </div>
          )}

          <form onSubmit={handleGenerateCode} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="verify-platform">1. Select Platform</Label>
              <select
                id="verify-platform"
                value={platform}
                disabled={Boolean(generatedCode)}
                onChange={(e) => setPlatform(e.target.value as Platform)}
                className="flex h-8 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm text-foreground outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-60 dark:bg-input/30"
              >
                <option value="UPWORK" className="bg-popover text-popover-foreground">
                  Upwork
                </option>
                <option value="FIVERR" className="bg-popover text-popover-foreground">
                  Fiverr
                </option>
                <option value="OTHER" className="bg-popover text-popover-foreground">
                  Other Marketplace / Portfolio
                </option>
              </select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="verify-url">2. Public Profile URL</Label>
              <Input
                id="verify-url"
                type="url"
                required
                disabled={Boolean(generatedCode)}
                value={profileUrl}
                onChange={(e) => setProfileUrl(e.target.value)}
                placeholder={
                  platform === "UPWORK"
                    ? "https://www.upwork.com/freelancers/~01..."
                    : platform === "FIVERR"
                      ? "https://www.fiverr.com/your_username"
                      : "https://..."
                }
              />
            </div>

            {!generatedCode && (
              <Button
                type="submit"
                disabled={isGenerating}
                className="w-full gap-1.5"
              >
                <KeySquare className="size-4" />
                <span>
                  {isGenerating
                    ? "Generating Code..."
                    : "Generate Unique Bio Code"}
                </span>
              </Button>
            )}
          </form>

          {generatedCode && (
            <div className="space-y-4 rounded-xl border border-emerald-500/35 bg-emerald-500/5 p-4">
              <div className="space-y-1">
                <div className="text-xs font-semibold text-foreground">
                  3. Paste This Code Temporarily in Your {platform} Bio
                </div>
                <p className="text-xs text-muted-foreground">
                  Add the code below anywhere in your public profile overview/bio. Once our admin approves your badge, you can remove it.
                </p>
              </div>

              <div className="flex items-center justify-between gap-2 rounded-lg border border-border bg-background px-3.5 py-2.5">
                <code className="font-mono text-base font-bold tracking-wider text-foreground">
                  {generatedCode}
                </code>
                <Button
                  type="button"
                  variant="outline"
                  size="xs"
                  onClick={handleCopy}
                >
                  {copied ? (
                    <>
                      <Check className="mr-1 size-3" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="mr-1 size-3" />
                      Copy Code
                    </>
                  )}
                </Button>
              </div>

              <div className="flex items-center justify-end gap-2">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={isSubmitting}
                  onClick={() => setGeneratedCode(null)}
                >
                  Edit URL
                </Button>
                <Button
                  type="button"
                  size="sm"
                  disabled={isSubmitting}
                  onClick={handleSubmitForReview}
                  className="gap-1.5"
                >
                  <Send className="size-3.5" />
                  <span>
                    {isSubmitting ? "Submitting..." : "Submit for Review"}
                  </span>
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Verification Requests History */}
      <Card className="border-border/80 lg:col-span-6">
        <CardHeader className="border-b border-border/60 pb-4">
          <CardTitle className="text-lg font-semibold">
            Verification Requests ({requests.length})
          </CardTitle>
          <CardDescription>
            Status of your submitted platform bio-code checks.
          </CardDescription>
        </CardHeader>

        <CardContent className="pt-5">
          {requests.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border py-12 text-center text-xs text-muted-foreground">
              No platform verifications submitted yet.
            </div>
          ) : (
            <div className="space-y-3">
              {requests.map((req) => (
                <div
                  key={req.id}
                  className="rounded-xl border border-border/80 bg-muted/20 p-3.5 text-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      {req.status === "APPROVED" ? (
                        <VerifiedPlatformBadge platform={req.platform} />
                      ) : (
                        <span className="font-semibold text-foreground">
                          {req.platform}
                        </span>
                      )}
                      <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-[11px]">
                        {req.verificationCode}
                      </code>
                    </div>

                    {req.status === "PENDING" && (
                      <Badge
                        variant="secondary"
                        className="gap-1 text-amber-700 dark:text-amber-300"
                      >
                        <Clock className="size-3" />
                        Pending Review
                      </Badge>
                    )}
                    {req.status === "REJECTED" && (
                      <Badge variant="destructive" className="gap-1">
                        <AlertCircle className="size-3" />
                        Rejected
                      </Badge>
                    )}
                  </div>

                  <a
                    href={req.profileUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-2 inline-flex items-center gap-1 truncate text-muted-foreground hover:text-foreground hover:underline"
                  >
                    <span className="truncate">{req.profileUrl}</span>
                    <ExternalLink className="size-3 shrink-0" />
                  </a>

                  {req.status === "REJECTED" && req.rejectionReason && (
                    <div className="mt-2 rounded-lg border border-destructive/30 bg-destructive/10 p-2 text-destructive">
                      <strong>Reason:</strong> {req.rejectionReason}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
