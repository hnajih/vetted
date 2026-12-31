"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { KeyRound, ShieldCheck } from "lucide-react";
import {
  loginWithCredentialsAction,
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

const DEMO_ACCOUNTS = [
  {
    label: "Freelancer (Elena)",
    email: "elena@vetted.dev",
    password: "Password123!",
  },
  {
    label: "Client (Alex @ Acme)",
    email: "alex@acme.io",
    password: "Password123!",
  },
  {
    label: "Admin Reviewer",
    email: "admin@vetted.dev",
    password: "Password123!",
  },
];

export function LoginForm({
  callbackUrl,
  googleEnabled,
}: {
  callbackUrl?: string;
  googleEnabled: boolean;
}) {
  const router = useRouter();
  const [isPending, startTransition] = React.useTransition();
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    startTransition(async () => {
      const res = await loginWithCredentialsAction({
        email,
        password,
        callbackUrl,
      });

      if (!res.ok) {
        setError(res.error);
        toast.error(res.error);
        return;
      }

      toast.success("Signed in successfully.");
      router.push(res.redirectTo || "/");
      router.refresh();
    });
  };

  return (
    <Card className="w-full max-w-md border-border/80">
      <CardHeader className="space-y-1">
        <div className="mb-1 flex size-9 items-center justify-center rounded-lg bg-foreground text-background">
          <ShieldCheck className="size-5" />
        </div>
        <CardTitle className="text-xl font-semibold">Sign in to Vetted</CardTitle>
        <CardDescription>
          Access your freelancer verification workspace, client inquiries, or admin review queue.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-4">
        {googleEnabled && (
          <>
            <form
              action={async () => {
                await signInWithGoogleAction(callbackUrl);
              }}
            >
              <Button
                type="submit"
                variant="outline"
                className="w-full"
                disabled={isPending}
              >
                Continue with Google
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
            <Label htmlFor="login-email">Email</Label>
            <Input
              id="login-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@company.com"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="login-password">Password</Label>
            <Input
              id="login-password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
            />
          </div>

          <Button type="submit" className="w-full" disabled={isPending}>
            {isPending ? "Signing in..." : "Sign in"}
          </Button>
        </form>

        {/* Quick-fill seeded test credentials */}
        <div className="rounded-lg border border-border/70 bg-muted/30 p-3">
          <div className="mb-2 flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
            <KeyRound className="size-3.5" />
            <span>Quick-fill seeded test accounts (Password123!)</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {DEMO_ACCOUNTS.map((acc) => (
              <Button
                key={acc.email}
                type="button"
                variant="outline"
                size="xs"
                onClick={() => {
                  setEmail(acc.email);
                  setPassword(acc.password);
                }}
              >
                {acc.label}
              </Button>
            ))}
          </div>
        </div>
      </CardContent>

      <CardFooter className="justify-center border-t border-border/60 pt-4 text-xs text-muted-foreground">
        <span>New to Vetted?&nbsp;</span>
        <Link
          href={
            callbackUrl
              ? `/signup?callbackUrl=${encodeURIComponent(callbackUrl)}`
              : "/signup"
          }
          className="font-medium text-foreground hover:underline"
        >
          Create an account
        </Link>
      </CardFooter>
    </Card>
  );
}
