"use server";

import { revalidatePath } from "next/cache";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { clientProfileSchema, inquirySchema } from "@/lib/validators";
import { sendNewClientInquiryEmail } from "@/lib/email";
import type { ActionResult } from "@/app/actions/auth";

export async function upsertClientProfileAction(input: {
  name?: string;
  companyName: string;
  websiteUrl?: string;
  linkedinUrl?: string;
}): Promise<ActionResult> {
  const session = await auth();
  if (!session?.user?.id) {
    return { ok: false, error: "You must be signed in." };
  }
  if (session.user.role !== "CLIENT" && session.user.role !== "ADMIN") {
    return {
      ok: false,
      error: "Only client accounts can manage a client profile.",
    };
  }

  const parsed = clientProfileSchema.safeParse(input);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    return { ok: false, error: firstIssue?.message || "Invalid profile details" };
  }

  const { name, companyName, websiteUrl, linkedinUrl } = parsed.data;

  await prisma.$transaction(async (tx) => {
    if (name) {
      await tx.user.update({
        where: { id: session.user.id },
        data: { name },
      });
    }

    await tx.clientProfile.upsert({
      where: { userId: session.user.id },
      update: {
        companyName,
        websiteUrl: websiteUrl ?? null,
        linkedinUrl: linkedinUrl ?? null,
      },
      create: {
        userId: session.user.id,
        companyName,
        websiteUrl: websiteUrl ?? null,
        linkedinUrl: linkedinUrl ?? null,
      },
    });
  });

  revalidatePath("/dashboard/client");
  return { ok: true, message: "Client profile saved." };
}

export async function createInquiryAction(input: {
  freelancerId: string;
  budgetRange: string;
  timeline: string;
  scope: string;
}): Promise<ActionResult> {
  const session = await auth();
  if (!session?.user?.id) {
    return { ok: false, error: "Please sign in as a Client to send an inquiry." };
  }

  if (session.user.role !== "CLIENT") {
    return {
      ok: false,
      error: "Only Client accounts can send hiring inquiries.",
    };
  }

  const parsed = inquirySchema.safeParse(input);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    return { ok: false, error: firstIssue?.message || "Invalid inquiry details" };
  }

  const clientProfile = await prisma.clientProfile.findUnique({
    where: { userId: session.user.id },
  });

  if (
    !clientProfile ||
    (!clientProfile.websiteUrl && !clientProfile.linkedinUrl)
  ) {
    return {
      ok: false,
      error:
        "Please complete your client onboarding (company website or LinkedIn URL) before sending inquiries.",
    };
  }

  const freelancer = await prisma.freelancerProfile.findUnique({
    where: { id: parsed.data.freelancerId },
    select: {
      id: true,
      username: true,
      user: {
        select: {
          email: true,
          name: true,
        },
      },
    },
  });

  if (!freelancer) {
    return { ok: false, error: "Freelancer profile not found." };
  }

  await prisma.inquiry.create({
    data: {
      clientId: clientProfile.id,
      freelancerId: freelancer.id,
      budgetRange: parsed.data.budgetRange,
      timeline: parsed.data.timeline,
      scope: parsed.data.scope,
      status: "NEW",
    },
  });

  try {
    await sendNewClientInquiryEmail({
      to: freelancer.user.email,
      freelancerName: freelancer.user.name || `@${freelancer.username}`,
      companyName: clientProfile.companyName,
      budgetRange: parsed.data.budgetRange,
      timeline: parsed.data.timeline,
      scope: parsed.data.scope,
    });
  } catch (err) {
    console.error("[EMAIL TRIGGER ERROR] Failed after createInquiryAction:", err);
  }

  revalidatePath(`/u/${freelancer.username}`);
  revalidatePath("/dashboard/client");
  revalidatePath("/dashboard/freelancer");

  return {
    ok: true,
    message: "Direct inquiry sent! The freelancer has been notified.",
  };
}
