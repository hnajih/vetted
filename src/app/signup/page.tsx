import { redirect } from "next/navigation";
import {
  auth,
  getDashboardPathForRole,
  isGoogleAuthConfigured,
} from "@/lib/auth";
import { SignupForm } from "@/components/signup-form";

export const dynamic = "force-dynamic";

export default async function SignupPage({
  searchParams,
}: {
  searchParams: Promise<{ role?: string; callbackUrl?: string }>;
}) {
  const session = await auth();
  const sp = await searchParams;

  if (session?.user) {
    redirect(getDashboardPathForRole(session.user.role));
  }

  const initialRole = sp.role === "CLIENT" ? "CLIENT" : "FREELANCER";

  return (
    <div className="flex min-h-[calc(100vh-8rem)] items-center justify-center px-4 py-12">
      <SignupForm
        initialRole={initialRole}
        callbackUrl={sp.callbackUrl}
        googleEnabled={isGoogleAuthConfigured}
      />
    </div>
  );
}
