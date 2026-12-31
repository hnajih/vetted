"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Briefcase, ShieldCheck, UserCheck } from "lucide-react";
import {
  registerUserAction,
  signInWithGoogleAction,
} from "@/app/actions/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";

export function SignupForm({
  initialRole = "FREELANCER",
  callbackUrl,
  googleEnabled,
}: {
  initialRole?: "FREELANCER" | "CLIENT";
  callbackUrl?: string;
  googleEnabled: boolean;
}) {
  const router = useRouter();
  const [isPending, startTransition] = React.useTransition();
  const [role, setRole] = React.useState<"FREELANCER" | "CLIENT">(initialRole);
  const [name, setName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    startTransition(async () => {
      const res = await registerUserAction({
        name,
        email,
        password,
        role,
      });

      if (!res.ok) {
        setError(res.error);
        toast.error(res.error);
        return;
      }

      toast.success("Account created! Let's complete your onboarding.");
      const target =
        role === "CLIENT"
          ? "/dashboard/client"
          : callbackUrl && callbackUrl.startsWith("/")
            ? callbackUrl
            : res.redirectTo || "/dashboard/freelancer";
      router.push(target);
      router.refresh();
    });
  };

  return (
    <Card className="w-full max-w-md border-border/80">
      <CardHeader className="space-y-1">
        <div className="mb-1 flex size-9 items-center justify-center rounded-lg bg-foreground text-background">
          <ShieldCheck className="size-5" />
        </div>
        <CardTitle className="text-xl font-semibold">
          Create your Vetted account
        </CardTitle>
        <CardDescription>
          Zero platform commissions. Direct verified relationships.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Role Selector */}
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => setRole("FREELANCER")}
            className={cn(
              "flex flex-col items-start gap-1 rounded-xl border p-3 text-left transition-all",
              role === "FREELANCER"
                ? "border-foreground bg-muted/60 ring-1 ring-foreground"
                : "border-border hover:border-foreground/30"
            )}
          >
            <UserCheck className="size-4 text-foreground" />
            <div className="text-xs font-semibold text-foreground">
              I&apos;m a Freelancer
            </div>
            <div className="text-[11px] text-muted-foreground">
              Verify reputation & get direct leads
            </div>
          </button>

          <button
            type="button"
            onClick={() => setRole("CLIENT")}
            className={cn(
              "flex flex-col items-start gap-1 rounded-xl border p-3 text-left transition-all",
              role === "CLIENT"
                ? "border-foreground bg-muted/60 ring-1 ring-foreground"
                : "border-border hover:border-foreground/30"
            )}
          >
            <Briefcase className="size-4 text-foreground" />
            <div className="text-xs font-semibold text-foreground">
              I&apos;m Hiring Talent
            </div>
            <div className="text-[11px] text-muted-foreground">
              Send zero-fee direct inquiries
            </div>
          </button>
        </div>

        {googleEnabled && (
          <>
            <form
              action={async () => {
                await signInWithGoogleAction("/onboarding");
              }}
            >
              <Button
                type="submit"
                variant="outline"
                className="w-full"
                disabled={isPending}
              >
                Sign up with Google
              </Button>
            </form>
            <div className="relative flex items-center justify-center">
              <Separator />
              <span className="bg-card px-2 text-[11px] text-muted-foreground uppercase">
                or email
              </span>
            </div>
          </>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5">
          {error && (
            <div className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive">
              {error}
            </div>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="signup-name">Full Name</Label>
            <Input
              id="signup-name"
              required
              minLength={2}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Jordan Lee"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="signup-email">Work or Personal Email</Label>
            <Input
              id="signup-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="jordan@company.com"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="signup-password">Password (min 8 characters)</Label>
            <Input
              id="signup-password"
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
            />
          </div>

          <Button type="submit" className="w-full" disabled={isPending}>
            {isPending
              ? "Creating account..."
              : role === "CLIENT"
                ? "Continue to Client Onboarding"
                : "Create Freelancer Account"}
          </Button>
        </form>
      </CardContent>

      <CardFooter className="justify-center border-t border-border/60 pt-4 text-xs text-muted-foreground">
        <span>Already have an account?&nbsp;</span>
        <Link href="/login" className="font-medium text-foreground hover:underline">
          Sign in
        </Link>
      </CardFooter>
    </Card>
  );
}
