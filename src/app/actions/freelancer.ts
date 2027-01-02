"use server";

import { revalidatePath } from "next/cache";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  freelancerProfileSchema,
  inquiryStatusSchema,
  portfolioProjectSchema,
  respondToInquirySchema,
  verificationRequestSchema,
} from "@/lib/validators";
import {
  sendInquiryAcceptedEmail,
  sendNewVerificationRequestAdminAlertEmail,
} from "@/lib/email";
import type { ActionResult } from "@/app/actions/auth";

async function requireFreelancerSession(): Promise<
  { ok: true; userId: string } | { ok: false; error: string }
> {
  const session = await auth();
  if (!session?.user?.id) {
    return { ok: false, error: "You must be signed in." };
  }
  if (session.user.role !== "FREELANCER" && session.user.role !== "ADMIN") {
    return { ok: false, error: "Freelancer role required." };
  }
  return { ok: true, userId: session.user.id };
}

export async function upsertFreelancerProfileAction(input: {
  name: string;
  username: string;
  headline: string;
  bio: string;
  skillsInput: string;
  hourlyRate: number | string;
  availability: "AVAILABLE" | "BOOKED";
  introVideoUrl?: string;
  avatarUrl?: string;
  bookingUrl?: string;
  directContactEmail?: string;
}): Promise<ActionResult> {
  const authCheck = await requireFreelancerSession();
  if (!authCheck.ok) {
    return { ok: false, error: authCheck.error };
  }

  const parsed = freelancerProfileSchema.safeParse(input);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    return { ok: false, error: firstIssue?.message || "Invalid profile details" };
  }

  const {
    name,
    username,
    headline,
    bio,
    skillsInput,
    hourlyRate,
    availability,
    introVideoUrl,
    avatarUrl,
    bookingUrl,
    directContactEmail,
  } = parsed.data;

  const skills = Array.from(
    new Set(
      skillsInput
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
    )
  ).slice(0, 20);

  if (skills.length === 0) {
    return { ok: false, error: "Please provide at least one skill." };
  }

  const usernameCollision = await prisma.freelancerProfile.findUnique({
    where: { username },
    select: { userId: true },
  });

  if (usernameCollision && usernameCollision.userId !== authCheck.userId) {
    return {
      ok: false,
      error: `Username "@${username}" is already taken. Choose another handle.`,
    };
  }

  await prisma.$transaction(async (tx) => {
    await tx.user.update({
      where: { id: authCheck.userId },
      data: { name },
    });

    await tx.freelancerProfile.upsert({
      where: { userId: authCheck.userId },
      update: {
        username,
        headline,
        bio,
        skills,
        hourlyRate,
        availability,
        introVideoUrl: introVideoUrl ?? null,
        avatarUrl: avatarUrl ?? null,
        bookingUrl: bookingUrl ?? null,
        directContactEmail: directContactEmail ?? null,
      },
      create: {
        userId: authCheck.userId,
        username,
        headline,
        bio,
        skills,
        hourlyRate,
        availability,
        introVideoUrl: introVideoUrl ?? null,
        avatarUrl: avatarUrl ?? null,
        bookingUrl: bookingUrl ?? null,
        directContactEmail: directContactEmail ?? null,
      },
    });
  });

  revalidatePath("/dashboard/freelancer");
  revalidatePath("/dashboard/freelancer/inquiries");
  revalidatePath("/dashboard/client");
  revalidatePath("/explore");
  revalidatePath(`/u/${username}`);
  revalidatePath("/");

  return { ok: true, message: "Freelancer profile updated." };
}

export async function toggleAvailabilityAction(
  availability: "AVAILABLE" | "BOOKED"
): Promise<ActionResult> {
  const authCheck = await requireFreelancerSession();
  if (!authCheck.ok) {
    return { ok: false, error: authCheck.error };
  }

  if (availability !== "AVAILABLE" && availability !== "BOOKED") {
    return { ok: false, error: "Invalid availability status." };
  }

  const profile = await prisma.freelancerProfile.findUnique({
    where: { userId: authCheck.userId },
    select: { id: true, username: true },
  });

  if (!profile) {
    return { ok: false, error: "Save your freelancer profile first." };
  }

  await prisma.freelancerProfile.update({
    where: { id: profile.id },
    data: { availability },
  });

  revalidatePath("/dashboard/freelancer");
  revalidatePath("/explore");
  revalidatePath(`/u/${profile.username}`);

  return {
    ok: true,
    message:
      availability === "AVAILABLE"
        ? "Status set to Available for Hire."
        : "Status set to Currently Booked.",
  };
}

export async function updateInquiryStatusAction(input: {
  inquiryId: string;
  status: "ARCHIVED";
}): Promise<ActionResult> {
  const authCheck = await requireFreelancerSession();
  if (!authCheck.ok) {
    return { ok: false, error: authCheck.error };
  }

  const parsed = inquiryStatusSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "Invalid status update." };
  }

  const profile = await prisma.freelancerProfile.findUnique({
    where: { userId: authCheck.userId },
    select: { id: true },
  });

  if (!profile) {
    return { ok: false, error: "Freelancer profile not found." };
  }

  const inquiry = await prisma.inquiry.findUnique({
    where: { id: parsed.data.inquiryId },
    select: { id: true, freelancerId: true },
  });

  if (!inquiry || inquiry.freelancerId !== profile.id) {
    return { ok: false, error: "Inquiry not found." };
  }

  await prisma.inquiry.update({
    where: { id: inquiry.id },
    data: { status: parsed.data.status },
  });

  revalidatePath("/dashboard/freelancer");
  revalidatePath("/dashboard/freelancer/inquiries");
  revalidatePath("/dashboard/client");

  return { ok: true, message: "Inquiry archived." };
}

export async function respondToInquiryAction(input: {
  inquiryId: string;
  decision: "ACCEPTED" | "DECLINED";
  freelancerNote?: string;
}): Promise<ActionResult> {
  const authCheck = await requireFreelancerSession();
  if (!authCheck.ok) {
    return { ok: false, error: authCheck.error };
  }

  const parsed = respondToInquirySchema.safeParse(input);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    return { ok: false, error: firstIssue?.message || "Invalid inquiry response." };
  }

  const { inquiryId, decision, freelancerNote } = parsed.data;

  const profile = await prisma.freelancerProfile.findUnique({
    where: { userId: authCheck.userId },
    select: {
      id: true,
      username: true,
      bookingUrl: true,
      directContactEmail: true,
      user: {
        select: {
          name: true,
          email: true,
        },
      },
    },
  });

  if (!profile) {
    return { ok: false, error: "Freelancer profile not found." };
  }

  const inquiry = await prisma.inquiry.findUnique({
    where: { id: inquiryId },
    select: {
      id: true,
      freelancerId: true,
      status: true,
      client: {
        select: {
          companyName: true,
          user: {
            select: {
              name: true,
              email: true,
            },
          },
        },
      },
    },
  });

  if (!inquiry || inquiry.freelancerId !== profile.id) {
    return { ok: false, error: "Inquiry not found." };
  }

  if (inquiry.status !== "NEW") {
    return {
      ok: false,
      error: "This inquiry has already been responded to.",
    };
  }

  const noteToSave =
    decision === "ACCEPTED" ? (freelancerNote ?? null) : null;

  const updated = await prisma.inquiry.updateMany({
    where: {
      id: inquiry.id,
      freelancerId: profile.id,
      status: "NEW",
    },
    data: {
      status: decision,
      freelancerNote: noteToSave,
      respondedAt: new Date(),
    },
  });

  if (updated.count === 0) {
    return {
      ok: false,
      error: "This inquiry has already been responded to.",
    };
  }

  if (decision === "ACCEPTED") {
    const freelancerName = profile.user.name || `@${profile.username}`;
    const contactEmail = profile.directContactEmail || profile.user.email;

    try {
      await sendInquiryAcceptedEmail({
        to: inquiry.client.user.email,
        clientName: inquiry.client.user.name,
        companyName: inquiry.client.companyName,
        freelancerName,
        contactEmail,
        bookingUrl: profile.bookingUrl,
        freelancerNote: noteToSave,
      });
    } catch (err) {
      console.error(
        "[EMAIL TRIGGER ERROR] Failed after respondToInquiryAction:",
        err
      );
    }
  }

  revalidatePath("/dashboard/freelancer");
  revalidatePath("/dashboard/freelancer/inquiries");
  revalidatePath("/dashboard/client");

  return {
    ok: true,
    message:
      decision === "ACCEPTED"
        ? "Inquiry accepted! Your contact details have been revealed to the client."
        : "Inquiry declined.",
  };
}

export async function savePortfolioProjectAction(input: {
  projectId?: string;
  title: string;
  problem: string;
  solution: string;
  outcome: string;
  liveUrl?: string;
  thumbnailUrl?: string;
  proofUrl?: string;
  submitForVerification?: boolean;
}): Promise<ActionResult> {
  const authCheck = await requireFreelancerSession();
  if (!authCheck.ok) {
    return { ok: false, error: authCheck.error };
  }

  const profile = await prisma.freelancerProfile.findUnique({
    where: { userId: authCheck.userId },
    select: {
      id: true,
      username: true,
      user: { select: { name: true } },
    },
  });

  if (!profile) {
    return {
      ok: false,
      error: "Please create your main Freelancer Profile first.",
    };
  }

  const parsed = portfolioProjectSchema.safeParse(input);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    return { ok: false, error: firstIssue?.message || "Invalid project fields" };
  }

  const {
    projectId,
    title,
    problem,
    solution,
    outcome,
    liveUrl,
    thumbnailUrl,
    proofUrl,
    submitForVerification,
  } = parsed.data;

  if (submitForVerification && !proofUrl) {
    return {
      ok: false,
      error:
        "Attach a private Proof URL (Loom walkthrough, GitHub repo, or Figma link) to submit for verification.",
    };
  }

  if (projectId) {
    const existing = await prisma.portfolioProject.findUnique({
      where: { id: projectId },
      select: { id: true, freelancerId: true, verificationStatus: true },
    });

    if (!existing || existing.freelancerId !== profile.id) {
      return { ok: false, error: "Portfolio project not found." };
    }

    const nextStatus = submitForVerification
      ? "PENDING"
      : existing.verificationStatus;

    await prisma.portfolioProject.update({
      where: { id: existing.id },
      data: {
        title,
        problem,
        solution,
        outcome,
        liveUrl: liveUrl ?? null,
        thumbnailUrl: thumbnailUrl ?? null,
        proofUrl: proofUrl ?? null,
        verificationStatus: nextStatus,
        ...(submitForVerification ? { rejectionReason: null } : {}),
      },
    });
  } else {
    await prisma.portfolioProject.create({
      data: {
        freelancerId: profile.id,
        title,
        problem,
        solution,
        outcome,
        liveUrl: liveUrl ?? null,
        thumbnailUrl: thumbnailUrl ?? null,
        proofUrl: proofUrl ?? null,
        verificationStatus: submitForVerification ? "PENDING" : "UNVERIFIED",
      },
    });
  }

  if (submitForVerification) {
    try {
      await sendNewVerificationRequestAdminAlertEmail({
        freelancerName: profile.user.name || `@${profile.username}`,
        username: profile.username,
        requestType: "PORTFOLIO_PROJECT",
        itemDetail: `Project: "${title}"`,
      });
    } catch (err) {
      console.error(
        "[EMAIL TRIGGER ERROR] Failed after savePortfolioProjectAction:",
        err
      );
    }
  }

  revalidatePath("/dashboard/freelancer/portfolio");
  revalidatePath(`/u/${profile.username}`);
  revalidatePath("/admin");

  return {
    ok: true,
    message: submitForVerification
      ? "Project saved and submitted to Admin Verification Queue."
      : "Portfolio project saved.",
  };
}

export async function submitProjectForVerificationAction(
  projectId: string
): Promise<ActionResult> {
  const authCheck = await requireFreelancerSession();
  if (!authCheck.ok) {
    return { ok: false, error: authCheck.error };
  }

  const profile = await prisma.freelancerProfile.findUnique({
    where: { userId: authCheck.userId },
    select: {
      id: true,
      username: true,
      user: { select: { name: true } },
    },
  });

  if (!profile) {
    return { ok: false, error: "Freelancer profile not found." };
  }

  const project = await prisma.portfolioProject.findUnique({
    where: { id: projectId },
    select: { id: true, freelancerId: true, title: true, proofUrl: true },
  });

  if (!project || project.freelancerId !== profile.id) {
    return { ok: false, error: "Project not found." };
  }

  if (!project.proofUrl) {
    return {
      ok: false,
      error:
        "Please edit the project and attach a private Proof URL before submitting for review.",
    };
  }

  await prisma.portfolioProject.update({
    where: { id: project.id },
    data: {
      verificationStatus: "PENDING",
      rejectionReason: null,
    },
  });

  try {
    await sendNewVerificationRequestAdminAlertEmail({
      freelancerName: profile.user.name || `@${profile.username}`,
      username: profile.username,
      requestType: "PORTFOLIO_PROJECT",
      itemDetail: `Project: "${project.title}"`,
    });
  } catch (err) {
    console.error(
      "[EMAIL TRIGGER ERROR] Failed after submitProjectForVerificationAction:",
      err
    );
  }

  revalidatePath("/dashboard/freelancer/portfolio");
  revalidatePath("/admin");

  return {
    ok: true,
    message: "Submitted for manual admin verification.",
  };
}

export async function deletePortfolioProjectAction(
  projectId: string
): Promise<ActionResult> {
  const authCheck = await requireFreelancerSession();
  if (!authCheck.ok) {
    return { ok: false, error: authCheck.error };
  }

  const profile = await prisma.freelancerProfile.findUnique({
    where: { userId: authCheck.userId },
    select: { id: true, username: true },
  });

  if (!profile) {
    return { ok: false, error: "Freelancer profile not found." };
  }

  const project = await prisma.portfolioProject.findUnique({
    where: { id: projectId },
    select: { id: true, freelancerId: true },
  });

  if (!project || project.freelancerId !== profile.id) {
    return { ok: false, error: "Project not found." };
  }

  await prisma.portfolioProject.delete({
    where: { id: project.id },
  });

  revalidatePath("/dashboard/freelancer/portfolio");
  revalidatePath(`/u/${profile.username}`);
  revalidatePath("/admin");

  return { ok: true, message: "Portfolio project deleted." };
}

export async function generateBioVerificationCodeAction(): Promise<
  ActionResult<{ code: string }>
> {
  const authCheck = await requireFreelancerSession();
  if (!authCheck.ok) {
    return { ok: false, error: authCheck.error };
  }

  for (let attempt = 0; attempt < 15; attempt++) {
    const digits = Math.floor(1000 + Math.random() * 9000);
    const candidate = `VERIFY-${digits}`;
    const existing = await prisma.verificationRequest.findUnique({
      where: { verificationCode: candidate },
      select: { id: true },
    });
    if (!existing) {
      return { ok: true, data: { code: candidate } };
    }
  }

  return {
    ok: false,
    error: "Could not generate a unique code. Please try again.",
  };
}

export async function submitVerificationRequestAction(input: {
  platform: "UPWORK" | "FIVERR" | "OTHER";
  profileUrl: string;
  verificationCode: string;
}): Promise<ActionResult> {
  const authCheck = await requireFreelancerSession();
  if (!authCheck.ok) {
    return { ok: false, error: authCheck.error };
  }

  const profile = await prisma.freelancerProfile.findUnique({
    where: { userId: authCheck.userId },
    select: {
      id: true,
      username: true,
      user: { select: { name: true } },
    },
  });

  if (!profile) {
    return {
      ok: false,
      error: "Please save your main Freelancer Profile before verifying external platforms.",
    };
  }

  const parsed = verificationRequestSchema.safeParse(input);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    return { ok: false, error: firstIssue?.message || "Invalid verification request" };
  }

  const { platform, profileUrl, verificationCode } = parsed.data;

  // Ensure code uniqueness; regenerate fallback if collision
  const finalCode = verificationCode;
  const codeExists = await prisma.verificationRequest.findUnique({
    where: { verificationCode: finalCode },
    select: { id: true },
  });
  if (codeExists) {
    return {
      ok: false,
      error: "This verification code was already used. Please generate a fresh code.",
    };
  }

  await prisma.verificationRequest.create({
    data: {
      freelancerId: profile.id,
      platform,
      profileUrl,
      verificationCode: finalCode,
      status: "PENDING",
    },
  });

  try {
    await sendNewVerificationRequestAdminAlertEmail({
      freelancerName: profile.user.name || `@${profile.username}`,
      username: profile.username,
      requestType: "PLATFORM_BIO_CODE",
      itemDetail: `${platform} (${finalCode}) — ${profileUrl}`,
    });
  } catch (err) {
    console.error(
      "[EMAIL TRIGGER ERROR] Failed after submitVerificationRequestAction:",
      err
    );
  }

  revalidatePath("/dashboard/freelancer/verify");
  revalidatePath("/admin");

  return {
    ok: true,
    message: "Bio-code verification submitted for Admin review!",
  };
}
