"use server";

import { revalidatePath } from "next/cache";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { adminReviewSchema } from "@/lib/validators";
import {
  sendPlatformVerificationReviewedEmail,
  sendPortfolioProjectReviewedEmail,
} from "@/lib/email";
import type { ActionResult } from "@/app/actions/auth";

async function requireAdminSession(): Promise<
  { ok: true; adminId: string } | { ok: false; error: string }
> {
  const session = await auth();
  if (!session?.user?.id) {
    return { ok: false, error: "Authentication required." };
  }
  if (session.user.role !== "ADMIN") {
    return { ok: false, error: "Forbidden: ADMIN role required." };
  }
  return { ok: true, adminId: session.user.id };
}

export async function reviewPlatformVerificationAction(input: {
  id: string;
  decision: "APPROVE" | "REJECT";
  rejectionReason?: string;
}): Promise<ActionResult> {
  const authCheck = await requireAdminSession();
  if (!authCheck.ok) {
    return { ok: false, error: authCheck.error };
  }

  const parsed = adminReviewSchema.safeParse(input);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    return { ok: false, error: firstIssue?.message || "Invalid review payload" };
  }

  const { id, decision, rejectionReason } = parsed.data;

  const request = await prisma.verificationRequest.findUnique({
    where: { id },
    include: {
      freelancer: {
        select: {
          username: true,
          user: {
            select: {
              email: true,
              name: true,
            },
          },
        },
      },
    },
  });

  if (!request) {
    return { ok: false, error: "Verification request not found." };
  }

  await prisma.verificationRequest.update({
    where: { id: request.id },
    data: {
      status: decision === "APPROVE" ? "APPROVED" : "REJECTED",
      rejectionReason: decision === "REJECT" ? rejectionReason ?? null : null,
      reviewedAt: new Date(),
    },
  });

  try {
    await sendPlatformVerificationReviewedEmail({
      to: request.freelancer.user.email,
      freelancerName:
        request.freelancer.user.name || `@${request.freelancer.username}`,
      username: request.freelancer.username,
      platform: request.platform,
      decision,
      rejectionReason: decision === "REJECT" ? rejectionReason : null,
    });
  } catch (err) {
    console.error(
      "[EMAIL TRIGGER ERROR] Failed after reviewPlatformVerificationAction:",
      err
    );
  }

  revalidatePath("/admin");
  revalidatePath("/explore");
  revalidatePath("/");
  revalidatePath(`/u/${request.freelancer.username}`);
  revalidatePath("/dashboard/freelancer/verify");

  return {
    ok: true,
    message:
      decision === "APPROVE"
        ? `Approved ${request.platform} verification for @${request.freelancer.username}.`
        : `Rejected ${request.platform} verification for @${request.freelancer.username}.`,
  };
}

export async function reviewPortfolioProjectAction(input: {
  id: string;
  decision: "APPROVE" | "REJECT";
  rejectionReason?: string;
}): Promise<ActionResult> {
  const authCheck = await requireAdminSession();
  if (!authCheck.ok) {
    return { ok: false, error: authCheck.error };
  }

  const parsed = adminReviewSchema.safeParse(input);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    return { ok: false, error: firstIssue?.message || "Invalid review payload" };
  }

  const { id, decision, rejectionReason } = parsed.data;

  const project = await prisma.portfolioProject.findUnique({
    where: { id },
    include: {
      freelancer: {
        select: {
          username: true,
          user: {
            select: {
              email: true,
              name: true,
            },
          },
        },
      },
    },
  });

  if (!project) {
    return { ok: false, error: "Portfolio project not found." };
  }

  await prisma.portfolioProject.update({
    where: { id: project.id },
    data: {
      verificationStatus: decision === "APPROVE" ? "VERIFIED" : "REJECTED",
      rejectionReason: decision === "REJECT" ? rejectionReason ?? null : null,
      reviewedAt: new Date(),
    },
  });

  try {
    await sendPortfolioProjectReviewedEmail({
      to: project.freelancer.user.email,
      freelancerName:
        project.freelancer.user.name || `@${project.freelancer.username}`,
      username: project.freelancer.username,
      projectTitle: project.title,
      decision,
      rejectionReason: decision === "REJECT" ? rejectionReason : null,
    });
  } catch (err) {
    console.error(
      "[EMAIL TRIGGER ERROR] Failed after reviewPortfolioProjectAction:",
      err
    );
  }

  revalidatePath("/admin");
  revalidatePath("/explore");
  revalidatePath(`/u/${project.freelancer.username}`);
  revalidatePath("/dashboard/freelancer/portfolio");

  return {
    ok: true,
    message:
      decision === "APPROVE"
        ? `Verified project "${project.title}" for @${project.freelancer.username}.`
        : `Rejected project "${project.title}".`,
  };
}
