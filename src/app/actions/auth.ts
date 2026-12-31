"use server";

import bcrypt from "bcryptjs";
import { AuthError } from "next-auth";
import { prisma } from "@/lib/prisma";
import { auth, getDashboardPathForRole, signIn, signOut } from "@/lib/auth";
import { signUpSchema } from "@/lib/validators";

export type ActionResult<T = undefined> =
  | { ok: true; message?: string; data?: T; redirectTo?: string }
  | { ok: false; error: string };

export async function registerUserAction(input: {
  name: string;
  email: string;
  password: string;
  role: "FREELANCER" | "CLIENT";
}): Promise<ActionResult> {
  const parsed = signUpSchema.safeParse(input);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    return { ok: false, error: firstIssue?.message || "Invalid input" };
  }

  const { name, email, password, role } = parsed.data;

  const existing = await prisma.user.findUnique({
    where: { email },
  });

  if (existing) {
    return {
      ok: false,
      error: "An account with this email already exists. Please sign in.",
    };
  }

  const passwordHash = await bcrypt.hash(password, 10);

  await prisma.user.create({
    data: {
      name,
      email,
      passwordHash,
      role,
    },
  });

  try {
    await signIn("credentials", {
      email,
      password,
      redirect: false,
    });
  } catch (err) {
    if (err instanceof AuthError) {
      return { ok: false, error: "Account created, please sign in manually." };
    }
    throw err;
  }

  return {
    ok: true,
    redirectTo: getDashboardPathForRole(role),
  };
}

export async function loginWithCredentialsAction(input: {
  email: string;
  password: string;
  callbackUrl?: string;
}): Promise<ActionResult> {
  const email = input.email.trim().toLowerCase();
  const password = input.password;

  if (!email || !password) {
    return { ok: false, error: "Email and password are required." };
  }

  const user = await prisma.user.findUnique({
    where: { email },
    select: { role: true },
  });

  try {
    await signIn("credentials", {
      email,
      password,
      redirect: false,
    });
  } catch (err) {
    if (err instanceof AuthError) {
      return { ok: false, error: "Invalid email or password." };
    }
    throw err;
  }

  const fallbackPath = getDashboardPathForRole(user?.role);
  const safeCallback =
    input.callbackUrl && input.callbackUrl.startsWith("/")
      ? input.callbackUrl
      : fallbackPath;

  return {
    ok: true,
    redirectTo: safeCallback,
  };
}

export async function selectRoleAction(
  role: "FREELANCER" | "CLIENT"
): Promise<ActionResult> {
  const session = await auth();
  if (!session?.user?.id) {
    return { ok: false, error: "Not authenticated" };
  }

  if (role !== "FREELANCER" && role !== "CLIENT") {
    return { ok: false, error: "Invalid role selection" };
  }

  await prisma.user.update({
    where: { id: session.user.id },
    data: { role },
  });

  return {
    ok: true,
    redirectTo: getDashboardPathForRole(role),
  };
}

export async function signOutAction() {
  await signOut({ redirectTo: "/" });
}

export async function signInWithGoogleAction(callbackUrl?: string) {
  await signIn("google", {
    redirectTo: callbackUrl && callbackUrl.startsWith("/") ? callbackUrl : "/onboarding",
  });
}
