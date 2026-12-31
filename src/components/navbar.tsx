import Link from "next/link";
import { ShieldCheck, Compass, LayoutDashboard, LogOut, ShieldAlert } from "lucide-react";
import { auth, getDashboardPathForRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { signOutAction } from "@/app/actions/auth";
import { ModeToggle } from "@/components/mode-toggle";
import { buttonVariants, Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export async function Navbar() {
  const session = await auth();
  const role = session?.user?.role;
  const dashboardHref = getDashboardPathForRole(role);

  let publicUsername: string | null = null;
  if (session?.user?.id && role === "FREELANCER") {
    const profile = await prisma.freelancerProfile.findUnique({
      where: { userId: session.user.id },
      select: { username: true },
    });
    publicUsername = profile?.username ?? null;
  }

  return (
    <header className="sticky top-0 z-40 w-full border-b border-border/70 bg-background/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <div className="flex items-center gap-6">
          <Link
            href="/"
            className="flex items-center gap-2 text-base font-semibold tracking-tight text-foreground"
          >
            <span className="flex size-8 items-center justify-center rounded-lg bg-foreground text-background">
              <ShieldCheck className="size-4.5" />
            </span>
            <span>Vetted</span>
            <Badge
              variant="secondary"
              className="hidden text-[10px] font-medium tracking-wide uppercase sm:inline-flex"
            >
              0% Fees
            </Badge>
          </Link>

          <nav className="hidden items-center gap-1 md:flex">
            <Link
              href="/explore"
              className={cn(
                buttonVariants({ variant: "ghost", size: "sm" }),
                "gap-1.5 text-muted-foreground hover:text-foreground"
              )}
            >
              <Compass className="size-4" />
              <span>Explore Talent</span>
            </Link>

            {session?.user && (
              <Link
                href={dashboardHref}
                className={cn(
                  buttonVariants({ variant: "ghost", size: "sm" }),
                  "gap-1.5 text-muted-foreground hover:text-foreground"
                )}
              >
                {role === "ADMIN" ? (
                  <>
                    <ShieldAlert className="size-4" />
                    <span>Admin Queue</span>
                  </>
                ) : (
                  <>
                    <LayoutDashboard className="size-4" />
                    <span>Dashboard</span>
                  </>
                )}
              </Link>
            )}

            {publicUsername && (
              <Link
                href={`/u/${publicUsername}`}
                className={cn(
                  buttonVariants({ variant: "ghost", size: "sm" }),
                  "text-muted-foreground hover:text-foreground"
                )}
              >
                Public Profile
              </Link>
            )}
          </nav>
        </div>

        <div className="flex items-center gap-2.5">
          <Link
            href="/explore"
            className={cn(
              buttonVariants({ variant: "ghost", size: "sm" }),
              "md:hidden"
            )}
          >
            Explore
          </Link>

          <ModeToggle />

          {session?.user ? (
            <div className="flex items-center gap-2">
              <Link
                href={dashboardHref}
                className={cn(
                  buttonVariants({ variant: "outline", size: "sm" }),
                  "hidden sm:inline-flex"
                )}
              >
                <span className="max-w-32 truncate">
                  {session.user.name || "Account"}
                </span>
                <span className="ml-1 rounded bg-muted px-1.5 py-0.5 text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
                  {role}
                </span>
              </Link>

              <form action={signOutAction}>
                <Button
                  type="submit"
                  variant="ghost"
                  size="sm"
                  title="Sign out"
                  className="text-muted-foreground hover:text-foreground"
                >
                  <LogOut className="size-4" />
                  <span className="hidden sm:inline">Sign out</span>
                </Button>
              </form>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                href="/login"
                className={cn(buttonVariants({ variant: "ghost", size: "sm" }))}
              >
                Sign in
              </Link>
              <Link
                href="/signup"
                className={cn(buttonVariants({ variant: "default", size: "sm" }))}
              >
                Get Started
              </Link>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
