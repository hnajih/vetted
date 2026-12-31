import { redirect } from "next/navigation";
import { Briefcase, UserCheck } from "lucide-react";
import { auth, getDashboardPathForRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { selectRoleAction } from "@/app/actions/auth";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export const dynamic = "force-dynamic";

export default async function OnboardingPage() {
  const session = await auth();
  if (!session?.user?.id) {
    redirect("/login");
  }

  if (session.user.role === "ADMIN") {
    redirect("/admin");
  }

  const existingUser = await prisma.user.findUnique({
    where: { id: session.user.id },
    include: {
      freelancerProfile: { select: { id: true } },
      clientProfile: { select: { id: true } },
    },
  });

  if (existingUser?.freelancerProfile || existingUser?.clientProfile) {
    redirect(getDashboardPathForRole(existingUser.role));
  }

  async function chooseFreelancer() {
    "use server";
    await selectRoleAction("FREELANCER");
    redirect("/dashboard/freelancer");
  }

  async function chooseClient() {
    "use server";
    await selectRoleAction("CLIENT");
    redirect("/dashboard/client");
  }

  return (
    <div className="mx-auto flex min-h-[calc(100vh-8rem)] max-w-2xl items-center justify-center px-4 py-12">
      <Card className="w-full border-border/80">
        <CardHeader>
          <CardTitle className="text-xl font-semibold">
            How would you like to use Vetted?
          </CardTitle>
          <CardDescription>
            Choose your account workspace to set up your profile.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <form action={chooseFreelancer}>
            <Button
              type="submit"
              variant="outline"
              className="flex h-auto w-full flex-col items-start gap-2 p-5 text-left whitespace-normal"
            >
              <UserCheck className="size-5 text-foreground" />
              <div className="text-sm font-semibold text-foreground">
                Join as Vetted Talent
              </div>
              <p className="text-xs font-normal text-muted-foreground">
                Verify your Upwork/Fiverr reputation, add proof-backed projects, and receive direct 0%-fee inquiries.
              </p>
            </Button>
          </form>

          <form action={chooseClient}>
            <Button
              type="submit"
              variant="outline"
              className="flex h-auto w-full flex-col items-start gap-2 p-5 text-left whitespace-normal"
            >
              <Briefcase className="size-5 text-foreground" />
              <div className="text-sm font-semibold text-foreground">
                Hire Independent Talent
              </div>
              <p className="text-xs font-normal text-muted-foreground">
                Verify your company via LinkedIn or website and send structured direct inquiries to verified specialists.
              </p>
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
