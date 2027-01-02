import { z } from "zod";
import { isValidIntroVideoUrl } from "@/lib/video";

const optionalHttpUrl = z
  .string()
  .trim()
  .optional()
  .or(z.literal(""))
  .transform((v) => (v ? v : undefined))
  .refine(
    (val) => {
      if (!val) return true;
      try {
        const u = new URL(val);
        return u.protocol === "http:" || u.protocol === "https:";
      } catch {
        return false;
      }
    },
    { message: "Must be a valid http:// or https:// URL" }
  );

const optionalEmail = z
  .string()
  .trim()
  .toLowerCase()
  .optional()
  .or(z.literal(""))
  .transform((v) => (v ? v : undefined))
  .refine(
    (val) => {
      if (!val) return true;
      return z.string().email().safeParse(val).success;
    },
    { message: "Enter a valid email address" }
  );

const requiredHttpUrl = z
  .string()
  .trim()
  .min(1, "URL is required")
  .refine(
    (val) => {
      try {
        const u = new URL(val);
        return u.protocol === "http:" || u.protocol === "https:";
      } catch {
        return false;
      }
    },
    { message: "Must be a valid http:// or https:// URL" }
  );

export const signUpSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(80),
  email: z.string().trim().toLowerCase().email("Enter a valid email address"),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(100),
  role: z.enum(["FREELANCER", "CLIENT"]),
});

export const freelancerProfileSchema = z.object({
  name: z.string().trim().min(2, "Name is required").max(80),
  username: z
    .string()
    .trim()
    .toLowerCase()
    .min(3, "Username must be at least 3 characters")
    .max(40, "Username must be 40 characters or fewer")
    .regex(
      /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
      "Username can only contain lowercase letters, numbers, and single hyphens"
    ),
  headline: z
    .string()
    .trim()
    .min(10, "Headline must be at least 10 characters")
    .max(140, "Headline must be under 140 characters"),
  bio: z
    .string()
    .trim()
    .min(30, "Bio must be at least 30 characters")
    .max(2500, "Bio must be under 2500 characters"),
  skillsInput: z
    .string()
    .trim()
    .min(2, "Enter at least one skill (comma-separated)"),
  hourlyRate: z.coerce
    .number()
    .int("Hourly rate must be a whole number")
    .min(10, "Minimum hourly rate is $10/hr")
    .max(2000, "Maximum hourly rate is $2,000/hr"),
  availability: z.enum(["AVAILABLE", "BOOKED"]),
  introVideoUrl: optionalHttpUrl.refine(
    (val) => isValidIntroVideoUrl(val),
    {
      message:
        "Intro video must be a valid Loom (loom.com/share/...) or YouTube link",
    }
  ),
  avatarUrl: optionalHttpUrl,
  bookingUrl: optionalHttpUrl,
  directContactEmail: optionalEmail,
});

export const portfolioProjectSchema = z.object({
  projectId: z.string().trim().optional(),
  title: z
    .string()
    .trim()
    .min(4, "Project title must be at least 4 characters")
    .max(120),
  problem: z
    .string()
    .trim()
    .min(15, "Describe the client problem (at least 15 characters)")
    .max(1500),
  solution: z
    .string()
    .trim()
    .min(15, "Describe your solution (at least 15 characters)")
    .max(1500),
  outcome: z
    .string()
    .trim()
    .min(10, "Describe the measurable outcome (at least 10 characters)")
    .max(1500),
  liveUrl: optionalHttpUrl,
  thumbnailUrl: optionalHttpUrl,
  proofUrl: optionalHttpUrl,
  submitForVerification: z.boolean().optional().default(false),
});

export const verificationRequestSchema = z.object({
  platform: z.enum(["UPWORK", "FIVERR", "OTHER"]),
  profileUrl: requiredHttpUrl,
  verificationCode: z
    .string()
    .trim()
    .regex(/^VERIFY-\d{4}$/, "Invalid verification code format"),
});

export const clientProfileSchema = z
  .object({
    name: z.string().trim().min(2, "Your name is required").max(80).optional(),
    companyName: z
      .string()
      .trim()
      .min(2, "Company or organization name is required")
      .max(120),
    websiteUrl: optionalHttpUrl,
    linkedinUrl: optionalHttpUrl,
  })
  .refine((data) => Boolean(data.websiteUrl || data.linkedinUrl), {
    message:
      "At least one of Company Website URL or LinkedIn URL is required for client verification.",
    path: ["websiteUrl"],
  });

export const inquirySchema = z.object({
  freelancerId: z.string().trim().min(1, "Freelancer is required"),
  budgetRange: z
    .string()
    .trim()
    .min(2, "Please select a budget range")
    .max(80),
  timeline: z.string().trim().min(2, "Please select an expected timeline").max(80),
  scope: z
    .string()
    .trim()
    .min(25, "Please provide at least 25 characters describing your project scope")
    .max(3000, "Scope must be under 3,000 characters"),
});

export const inquiryStatusSchema = z.object({
  inquiryId: z.string().trim().min(1),
  status: z.enum(["ARCHIVED"]),
});

export const respondToInquirySchema = z.object({
  inquiryId: z.string().trim().min(1, "Inquiry ID is required"),
  decision: z.enum(["ACCEPTED", "DECLINED"]),
  freelancerNote: z
    .string()
    .trim()
    .max(500, "Welcome note must be 500 characters or fewer")
    .optional()
    .transform((v) => (v ? v : undefined)),
});

export const adminReviewSchema = z
  .object({
    id: z.string().trim().min(1, "Item ID is required"),
    decision: z.enum(["APPROVE", "REJECT"]),
    rejectionReason: z
      .string()
      .trim()
      .optional()
      .transform((v) => (v ? v : undefined)),
  })
  .refine(
    (data) =>
      data.decision === "APPROVE" ||
      (data.rejectionReason && data.rejectionReason.length >= 5),
    {
      message: "Please provide a clear rejection reason (at least 5 characters)",
      path: ["rejectionReason"],
    }
  );
