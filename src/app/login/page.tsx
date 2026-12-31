import { redirect } from "next/navigation";
import {
  auth,
  getDashboardPathForRole,
  isGoogleAuthConfigured,
} from "@/lib/auth";
import { LoginForm } from "@/components/login-form";

export const dynamic = "force-dynamic";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ callbackUrl?: string }>;
}) {
  const session = await auth();
  const sp = await searchParams;

  if (session?.user) {
    redirect(
      sp.callbackUrl && sp.callbackUrl.startsWith("/")
        ? sp.callbackUrl
        : getDashboardPathForRole(session.user.role)
    );
  }

  return (
    <div className="flex min-h-[calc(100vh-8rem)] items-center justify-center px-4 py-12">
      <LoginForm
        callbackUrl={sp.callbackUrl}
        googleEnabled={isGoogleAuthConfigured}
      />
    </div>
  );
}
