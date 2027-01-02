import { Resend } from "resend";
import type { Platform } from "@prisma/client";

function getAppUrl(): string {
  const raw =
    process.env.NEXT_PUBLIC_APP_URL?.trim() ||
    process.env.AUTH_URL?.trim() ||
    "http://localhost:3000";
  return raw.replace(/\/+$/, "");
}

function getEmailFrom(): string {
  return (
    process.env.EMAIL_FROM?.trim() || "Vetted <notifications@vetted.dev>"
  );
}

function getAdminEmail(): string {
  return process.env.ADMIN_EMAIL?.trim() || "admin@vetted.dev";
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function truncatePreview(text: string, maxLength = 240): string {
  const normalized = text.trim().replace(/\s+/g, " ");
  if (normalized.length <= maxLength) return normalized;
  return `${normalized.slice(0, maxLength - 1).trimEnd()}…`;
}

const PLATFORM_NAMES: Record<Platform, string> = {
  UPWORK: "Upwork",
  FIVERR: "Fiverr",
  OTHER: "External Platform",
};

function renderEmailLayout({
  preheader,
  badgeText,
  badgeTone = "neutral",
  heading,
  bodyHtml,
  ctaLabel,
  ctaUrl,
  secondaryLinkLabel,
  secondaryLinkUrl,
  footerNote,
}: {
  preheader: string;
  badgeText: string;
  badgeTone?: "emerald" | "red" | "neutral";
  heading: string;
  bodyHtml: string;
  ctaLabel: string;
  ctaUrl: string;
  secondaryLinkLabel?: string;
  secondaryLinkUrl?: string;
  footerNote?: string;
}): string {
  const badgeStyles =
    badgeTone === "emerald"
      ? "background-color:#ecfdf5;color:#047857;border:1px solid #a7f3d0;"
      : badgeTone === "red"
        ? "background-color:#fef2f2;color:#b91c1c;border:1px solid #fecaca;"
        : "background-color:#f4f4f5;color:#3f3f46;border:1px solid #e4e4e7;";

  return `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${escapeHtml(heading)}</title>
  </head>
  <body style="margin:0;padding:0;background-color:#fafafa;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#18181b;">
    <div style="display:none;max-height:0;overflow:hidden;opacity:0;">
      ${escapeHtml(preheader)}
    </div>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#fafafa;padding:32px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background-color:#ffffff;border:1px solid #e4e4e7;border-radius:14px;padding:32px;">
            <tr>
              <td style="padding-bottom:20px;border-bottom:1px solid #f4f4f5;">
                <span style="font-size:15px;font-weight:700;letter-spacing:-0.02em;color:#09090b;">Vetted</span>
                <span style="margin-left:8px;font-size:11px;font-weight:600;text-transform:uppercase;letter-spacing:0.04em;color:#71717a;">0% Fees</span>
              </td>
            </tr>
            <tr>
              <td style="padding-top:24px;">
                <span style="display:inline-block;padding:3px 10px;border-radius:9999px;font-size:11px;font-weight:600;letter-spacing:0.02em;${badgeStyles}">
                  ${escapeHtml(badgeText)}
                </span>
                <h1 style="margin:14px 0 12px 0;font-size:20px;line-height:1.35;font-weight:600;letter-spacing:-0.02em;color:#09090b;">
                  ${escapeHtml(heading)}
                </h1>
                <div style="font-size:14px;line-height:1.6;color:#3f3f46;">
                  ${bodyHtml}
                </div>
                <div style="margin-top:26px;margin-bottom:8px;">
                  <a href="${escapeHtml(ctaUrl)}" style="display:inline-block;background-color:#18181b;color:#ffffff;text-decoration:none;font-size:13px;font-weight:600;padding:10px 18px;border-radius:8px;">
                    ${escapeHtml(ctaLabel)}
                  </a>
                </div>
                ${
                  secondaryLinkLabel && secondaryLinkUrl
                    ? `<p style="margin:12px 0 0 0;font-size:12px;line-height:1.5;"><a href="${escapeHtml(secondaryLinkUrl)}" style="color:#18181b;font-weight:500;text-decoration:underline;">${escapeHtml(secondaryLinkLabel)}</a></p>`
                    : ""
                }
                ${
                  footerNote
                    ? `<p style="margin:18px 0 0 0;font-size:12px;line-height:1.5;color:#71717a;">${escapeHtml(footerNote)}</p>`
                    : ""
                }
              </td>
            </tr>
            <tr>
              <td style="padding-top:24px;margin-top:24px;border-top:1px solid #f4f4f5;font-size:11px;line-height:1.5;color:#a1a1aa;">
                Vetted — Independent proof-backed talent directory · Direct hiring with zero platform commissions.
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

/**
 * Centralized resilient mailer.
 * - Falls back to structured server console logging when RESEND_API_KEY is missing.
 * - Never throws so email issues cannot break or roll back database mutations.
 */
export async function sendTransactionalEmail({
  to,
  subject,
  html,
  text,
  replyTo,
}: {
  to: string;
  subject: string;
  html: string;
  text: string;
  replyTo?: string;
}): Promise<void> {
  const from = getEmailFrom();
  const apiKey = process.env.RESEND_API_KEY?.trim();

  try {
    if (!apiKey) {
      console.info(
        [
          "",
          "================ [EMAIL DEV FALLBACK] ================",
          `From:     ${from}`,
          `To:       ${to}`,
          ...(replyTo ? [`Reply-To: ${replyTo}`] : []),
          `Subject:  ${subject}`,
          "--- Body (Text) ---",
          text,
          "--- Body (HTML) ---",
          html,
          "======================================================",
          "",
        ].join("\n")
      );
      return;
    }

    const resend = new Resend(apiKey);
    const { error } = await resend.emails.send({
      from,
      to,
      ...(replyTo ? { replyTo } : {}),
      subject,
      html,
      text,
    });

    if (error) {
      console.error("[EMAIL ERROR] Resend API returned an error:", error);
    }
  } catch (err) {
    console.error("[EMAIL ERROR] Failed to dispatch transactional email:", err);
  }
}

/**
 * 1. New Client Inquiry -> Freelancer
 * Intentionally excludes the client's raw email address to keep communication inside the dashboard.
 */
export async function sendNewClientInquiryEmail(params: {
  to: string;
  freelancerName: string;
  companyName: string;
  budgetRange: string;
  timeline: string;
  scope: string;
}): Promise<void> {
  try {
    const appUrl = getAppUrl();
    const dashboardUrl = `${appUrl}/dashboard/freelancer`;
    const scopePreview = truncatePreview(params.scope, 260);
    const subject = `New direct hiring inquiry from ${params.companyName}`;

    const bodyHtml = `
      <p style="margin:0 0 14px 0;">Hi ${escapeHtml(params.freelancerName)},</p>
      <p style="margin:0 0 16px 0;">
        <strong>${escapeHtml(params.companyName)}</strong> just sent you a zero-fee direct project inquiry on Vetted.
      </p>
      <div style="background-color:#fafafa;border:1px solid #e4e4e7;border-radius:10px;padding:16px;margin-bottom:16px;">
        <div style="font-size:12px;color:#52525b;margin-bottom:8px;">
          <strong style="color:#18181b;">Company:</strong> ${escapeHtml(params.companyName)}
        </div>
        <div style="font-size:12px;color:#52525b;margin-bottom:8px;">
          <strong style="color:#18181b;">Estimated Budget:</strong> ${escapeHtml(params.budgetRange)}
        </div>
        <div style="font-size:12px;color:#52525b;margin-bottom:12px;">
          <strong style="color:#18181b;">Target Timeline:</strong> ${escapeHtml(params.timeline)}
        </div>
        <div style="font-size:11px;font-weight:600;text-transform:uppercase;letter-spacing:0.04em;color:#71717a;margin-bottom:4px;">
          Scope Preview
        </div>
        <p style="margin:0;font-size:13px;line-height:1.55;color:#27272a;">
          &ldquo;${escapeHtml(scopePreview)}&rdquo;
        </p>
      </div>
      <p style="margin:0;">
        Review the full project brief, verified company links, and update the inquiry status in your dashboard.
      </p>
    `;

    const html = renderEmailLayout({
      preheader: `${params.companyName} sent a direct inquiry (${params.budgetRange}, ${params.timeline}).`,
      badgeText: "New Direct Inquiry",
      badgeTone: "emerald",
      heading: `New project inquiry from ${params.companyName}`,
      bodyHtml,
      ctaLabel: "View Inquiry in Dashboard",
      ctaUrl: dashboardUrl,
      footerNote:
        "For privacy and spam protection, raw email addresses are hidden. View verified company & LinkedIn details inside your Freelancer Workspace.",
    });

    const text = [
      `Hi ${params.freelancerName},`,
      "",
      `${params.companyName} sent you a zero-fee direct hiring inquiry on Vetted.`,
      "",
      `Company: ${params.companyName}`,
      `Budget Range: ${params.budgetRange}`,
      `Timeline: ${params.timeline}`,
      `Scope Preview: "${scopePreview}"`,
      "",
      `Review full details in your Freelancer Dashboard: ${dashboardUrl}`,
    ].join("\n");

    await sendTransactionalEmail({
      to: params.to,
      subject,
      html,
      text,
    });
  } catch (err) {
    console.error("[EMAIL ERROR] sendNewClientInquiryEmail failed:", err);
  }
}

/**
 * 2. Platform Verification Reviewed -> Freelancer
 */
export async function sendPlatformVerificationReviewedEmail(params: {
  to: string;
  freelancerName: string;
  username: string;
  platform: Platform;
  decision: "APPROVE" | "REJECT";
  rejectionReason?: string | null;
}): Promise<void> {
  try {
    const appUrl = getAppUrl();
    const platformLabel = PLATFORM_NAMES[params.platform];
    const isApproved = params.decision === "APPROVE";

    if (isApproved) {
      const publicProfileUrl = `${appUrl}/u/${params.username}`;
      const subject = `Your ${platformLabel} verification badge is now live`;

      const bodyHtml = `
        <p style="margin:0 0 14px 0;">Hi ${escapeHtml(params.freelancerName)},</p>
        <p style="margin:0 0 14px 0;">
          Great news — our review team verified your bio challenge code and approved your <strong>${escapeHtml(platformLabel)} Verified</strong> badge.
        </p>
        <p style="margin:0;">
          Your verified badge is now displayed on your public profile and makes you discoverable in the default Vetted directory. You may safely remove the temporary verification code from your external bio.
        </p>
      `;

      const html = renderEmailLayout({
        preheader: `Your ${platformLabel} Verified badge is now active on @${params.username}.`,
        badgeText: `${platformLabel} Approved`,
        badgeTone: "emerald",
        heading: `${platformLabel} verification approved`,
        bodyHtml,
        ctaLabel: "View Your Public Profile",
        ctaUrl: publicProfileUrl,
      });

      const text = [
        `Hi ${params.freelancerName},`,
        "",
        `Your ${platformLabel} verification request has been approved!`,
        `Your verified badge is now live on your public profile: ${publicProfileUrl}`,
        "",
        "You can now remove the temporary VERIFY-XXXX code from your external profile bio.",
      ].join("\n");

      await sendTransactionalEmail({ to: params.to, subject, html, text });
      return;
    }

    const verifyUrl = `${appUrl}/dashboard/freelancer/verify`;
    const reason =
      params.rejectionReason?.trim() ||
      "The expected verification code could not be confirmed on the submitted profile URL.";
    const subject = `Action required: ${platformLabel} verification update`;

    const bodyHtml = `
      <p style="margin:0 0 14px 0;">Hi ${escapeHtml(params.freelancerName)},</p>
      <p style="margin:0 0 14px 0;">
        Our review team could not approve your recent <strong>${escapeHtml(platformLabel)}</strong> bio-code verification request.
      </p>
      <div style="background-color:#fef2f2;border:1px solid #fecaca;border-radius:10px;padding:14px;margin-bottom:16px;">
        <div style="font-size:11px;font-weight:600;text-transform:uppercase;letter-spacing:0.04em;color:#b91c1c;margin-bottom:4px;">
          Reviewer Feedback
        </div>
        <p style="margin:0;font-size:13px;line-height:1.5;color:#7f1d1d;">
          ${escapeHtml(reason)}
        </p>
      </div>
      <p style="margin:0;">
        Make sure the generated code is visible in your public profile bio and submit a new verification check whenever you&apos;re ready.
      </p>
    `;

    const html = renderEmailLayout({
      preheader: `Update needed for your ${platformLabel} verification request.`,
      badgeText: "Verification Needs Attention",
      badgeTone: "red",
      heading: `${platformLabel} verification not approved`,
      bodyHtml,
      ctaLabel: "Resubmit Bio-Code Verification",
      ctaUrl: verifyUrl,
    });

    const text = [
      `Hi ${params.freelancerName},`,
      "",
      `We couldn't approve your ${platformLabel} bio-code verification request.`,
      `Reviewer Feedback: ${reason}`,
      "",
      `Update and resubmit here: ${verifyUrl}`,
    ].join("\n");

    await sendTransactionalEmail({ to: params.to, subject, html, text });
  } catch (err) {
    console.error(
      "[EMAIL ERROR] sendPlatformVerificationReviewedEmail failed:",
      err
    );
  }
}

/**
 * 3. Portfolio Project Reviewed -> Freelancer
 */
export async function sendPortfolioProjectReviewedEmail(params: {
  to: string;
  freelancerName: string;
  username: string;
  projectTitle: string;
  decision: "APPROVE" | "REJECT";
  rejectionReason?: string | null;
}): Promise<void> {
  try {
    const appUrl = getAppUrl();
    const isVerified = params.decision === "APPROVE";

    if (isVerified) {
      const publicProfileUrl = `${appUrl}/u/${params.username}`;
      const subject = `"Verified Project" badge awarded: ${params.projectTitle}`;

      const bodyHtml = `
        <p style="margin:0 0 14px 0;">Hi ${escapeHtml(params.freelancerName)},</p>
        <p style="margin:0 0 14px 0;">
          Our team reviewed your confidential proof artifact and verified your case study <strong>&ldquo;${escapeHtml(params.projectTitle)}&rdquo;</strong>.
        </p>
        <p style="margin:0;">
          It now displays a prominent <strong>Verified Project</strong> badge on your shareable public profile (your private proof link remains strictly confidential).
        </p>
      `;

      const html = renderEmailLayout({
        preheader: `"${params.projectTitle}" now displays a Verified Project badge on your profile.`,
        badgeText: "Verified Project",
        badgeTone: "emerald",
        heading: "Your portfolio case study is verified",
        bodyHtml,
        ctaLabel: "View Verified Case Study",
        ctaUrl: publicProfileUrl,
      });

      const text = [
        `Hi ${params.freelancerName},`,
        "",
        `Your portfolio project "${params.projectTitle}" has been verified!`,
        `It now displays a "Verified Project" badge on your public profile: ${publicProfileUrl}`,
      ].join("\n");

      await sendTransactionalEmail({ to: params.to, subject, html, text });
      return;
    }

    const portfolioUrl = `${appUrl}/dashboard/freelancer/portfolio`;
    const reason =
      params.rejectionReason?.trim() ||
      "We could not verify ownership or access the private proof link provided.";
    const subject = `Action required: Portfolio verification for "${params.projectTitle}"`;

    const bodyHtml = `
      <p style="margin:0 0 14px 0;">Hi ${escapeHtml(params.freelancerName)},</p>
      <p style="margin:0 0 14px 0;">
        Our review team could not verify your portfolio project <strong>&ldquo;${escapeHtml(params.projectTitle)}&rdquo;</strong> yet.
      </p>
      <div style="background-color:#fef2f2;border:1px solid #fecaca;border-radius:10px;padding:14px;margin-bottom:16px;">
        <div style="font-size:11px;font-weight:600;text-transform:uppercase;letter-spacing:0.04em;color:#b91c1c;margin-bottom:4px;">
          Reviewer Feedback
        </div>
        <p style="margin:0;font-size:13px;line-height:1.5;color:#7f1d1d;">
          ${escapeHtml(reason)}
        </p>
      </div>
      <p style="margin:0;">
        You can update your private proof link or project details in your Portfolio Workspace and resubmit for review anytime.
      </p>
    `;

    const html = renderEmailLayout({
      preheader: `Feedback on your portfolio verification request for "${params.projectTitle}".`,
      badgeText: "Proof Update Needed",
      badgeTone: "red",
      heading: "Portfolio verification needs an update",
      bodyHtml,
      ctaLabel: "Update & Resubmit Project",
      ctaUrl: portfolioUrl,
    });

    const text = [
      `Hi ${params.freelancerName},`,
      "",
      `Our team could not verify "${params.projectTitle}" yet.`,
      `Reviewer Feedback: ${reason}`,
      "",
      `Update your proof link and resubmit here: ${portfolioUrl}`,
    ].join("\n");

    await sendTransactionalEmail({ to: params.to, subject, html, text });
  } catch (err) {
    console.error(
      "[EMAIL ERROR] sendPortfolioProjectReviewedEmail failed:",
      err
    );
  }
}

/**
 * 4. New Verification Request Alert -> Admin
 */
export async function sendNewVerificationRequestAdminAlertEmail(params: {
  freelancerName: string;
  username: string;
  requestType: "PLATFORM_BIO_CODE" | "PORTFOLIO_PROJECT";
  itemDetail: string;
}): Promise<void> {
  try {
    const appUrl = getAppUrl();
    const adminUrl = `${appUrl}/admin`;
    const adminEmail = getAdminEmail();

    const typeLabel =
      params.requestType === "PLATFORM_BIO_CODE"
        ? "Platform Bio-Code Verification"
        : "Portfolio Project Verification";

    const subject = `[Admin Queue] New ${typeLabel} from ${params.freelancerName}`;

    const bodyHtml = `
      <p style="margin:0 0 14px 0;">
        A new manual verification request is waiting in the Vetted Admin Queue.
      </p>
      <div style="background-color:#fafafa;border:1px solid #e4e4e7;border-radius:10px;padding:16px;margin-bottom:16px;">
        <div style="font-size:12px;color:#52525b;margin-bottom:8px;">
          <strong style="color:#18181b;">Freelancer:</strong> ${escapeHtml(params.freelancerName)} (@${escapeHtml(params.username)})
        </div>
        <div style="font-size:12px;color:#52525b;margin-bottom:8px;">
          <strong style="color:#18181b;">Request Type:</strong> ${escapeHtml(typeLabel)}
        </div>
        <div style="font-size:12px;color:#52525b;">
          <strong style="color:#18181b;">Submission:</strong> ${escapeHtml(params.itemDetail)}
        </div>
      </div>
      <p style="margin:0;">
        Open the Admin Queue to inspect the submitted evidence and approve or reject the request.
      </p>
    `;

    const html = renderEmailLayout({
      preheader: `${params.freelancerName} (@${params.username}) submitted a ${typeLabel}.`,
      badgeText: "Admin Review Queue",
      badgeTone: "neutral",
      heading: `New ${typeLabel}`,
      bodyHtml,
      ctaLabel: "Open Admin Approval Queue",
      ctaUrl: adminUrl,
    });

    const text = [
      "New Verification Request in Vetted Admin Queue",
      "",
      `Freelancer: ${params.freelancerName} (@${params.username})`,
      `Request Type: ${typeLabel}`,
      `Submission: ${params.itemDetail}`,
      "",
      `Review now: ${adminUrl}`,
    ].join("\n");

    await sendTransactionalEmail({
      to: adminEmail,
      subject,
      html,
      text,
    });
  } catch (err) {
    console.error(
      "[EMAIL ERROR] sendNewVerificationRequestAdminAlertEmail failed:",
      err
    );
  }
}

/**
 * 5. Inquiry Accepted -> Client
 * Reveals the freelancer's direct contact email, optional booking URL, and optional welcome note.
 */
export async function sendInquiryAcceptedEmail(params: {
  to: string;
  clientName?: string | null;
  companyName: string;
  freelancerName: string;
  contactEmail: string;
  bookingUrl?: string | null;
  freelancerNote?: string | null;
}): Promise<void> {
  try {
    const appUrl = getAppUrl();
    const clientDashboardUrl = `${appUrl}/dashboard/client`;
    const greetingName = params.clientName?.trim() || params.companyName;
    const note = params.freelancerNote?.trim() || null;
    const bookingUrl = params.bookingUrl?.trim() || null;
    const subject = `${params.freelancerName} accepted your inquiry on Vetted`;

    const noteHtml = note
      ? `
      <div style="background-color:#ecfdf5;border:1px solid #a7f3d0;border-radius:10px;padding:14px 16px;margin-bottom:16px;">
        <div style="font-size:11px;font-weight:600;text-transform:uppercase;letter-spacing:0.04em;color:#047857;margin-bottom:4px;">
          Note from ${escapeHtml(params.freelancerName)}
        </div>
        <p style="margin:0;font-size:13px;line-height:1.55;color:#064e3b;white-space:pre-line;">
          &ldquo;${escapeHtml(note)}&rdquo;
        </p>
      </div>`
      : "";

    const bodyHtml = `
      <p style="margin:0 0 14px 0;">Hi ${escapeHtml(greetingName)},</p>
      <p style="margin:0 0 16px 0;">
        <strong>${escapeHtml(params.freelancerName)}</strong> accepted your direct project inquiry and unlocked their off-platform contact details so you can connect directly with zero platform fees.
      </p>
      ${noteHtml}
      <div style="background-color:#fafafa;border:1px solid #e4e4e7;border-radius:10px;padding:16px;margin-bottom:16px;">
        <div style="font-size:11px;font-weight:600;text-transform:uppercase;letter-spacing:0.04em;color:#71717a;margin-bottom:8px;">
          Unlocked Direct Contact
        </div>
        <div style="font-size:13px;color:#18181b;margin-bottom:${bookingUrl ? "8px" : "0"};">
          <strong>Direct Email:</strong>
          <a href="mailto:${escapeHtml(params.contactEmail)}" style="color:#047857;font-weight:600;text-decoration:underline;">
            ${escapeHtml(params.contactEmail)}
          </a>
        </div>
        ${
          bookingUrl
            ? `<div style="font-size:13px;color:#18181b;">
          <strong>Booking Link:</strong>
          <a href="${escapeHtml(bookingUrl)}" style="color:#047857;font-weight:600;text-decoration:underline;">
            ${escapeHtml(bookingUrl)}
          </a>
        </div>`
            : ""
        }
      </div>
      <p style="margin:0;">
        You can reply directly to this email${bookingUrl ? ", book a call using the button below," : ""} or view your unlocked contact card anytime in your Client Dashboard.
      </p>
    `;

    const html = renderEmailLayout({
      preheader: `${params.freelancerName} accepted your inquiry and shared their direct contact details.`,
      badgeText: "Inquiry Accepted",
      badgeTone: "emerald",
      heading: `${params.freelancerName} accepted your inquiry`,
      bodyHtml,
      ctaLabel: bookingUrl
        ? `Book a Call with ${params.freelancerName}`
        : "Open Client Dashboard",
      ctaUrl: bookingUrl || clientDashboardUrl,
      ...(bookingUrl
        ? {
            secondaryLinkLabel: "View unlocked contact in Client Dashboard →",
            secondaryLinkUrl: clientDashboardUrl,
          }
        : {}),
      footerNote:
        "Vetted charges 0% commission — coordinate scope, contracts, and billing directly with your freelancer.",
    });

    const text = [
      `Hi ${greetingName},`,
      "",
      `${params.freelancerName} accepted your direct project inquiry on Vetted and shared their direct contact details.`,
      ...(note ? ["", `Note from ${params.freelancerName}:`, `"${note}"`] : []),
      "",
      `Direct Email: ${params.contactEmail}`,
      ...(bookingUrl ? [`Book a Call: ${bookingUrl}`] : []),
      "",
      `View in your Client Dashboard: ${clientDashboardUrl}`,
    ].join("\n");

    await sendTransactionalEmail({
      to: params.to,
      replyTo: params.contactEmail,
      subject,
      html,
      text,
    });
  } catch (err) {
    console.error("[EMAIL ERROR] sendInquiryAcceptedEmail failed:", err);
  }
}

