import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("🌱 Seeding Vetted MVP database...");

  // Clean existing records in reverse dependency order for idempotency
  await prisma.inquiry.deleteMany();
  await prisma.portfolioProject.deleteMany();
  await prisma.verificationRequest.deleteMany();
  await prisma.freelancerProfile.deleteMany();
  await prisma.clientProfile.deleteMany();
  await prisma.account.deleteMany();
  await prisma.user.deleteMany();

  const passwordHash = await bcrypt.hash("Password123!", 10);

  // 1. Admin User
  const admin = await prisma.user.create({
    data: {
      email: "admin@vetted.dev",
      name: "Jordan Vance (Admin)",
      passwordHash,
      role: "ADMIN",
    },
  });

  // 2. Freelancer 1: Elena Rostova (Full-Stack Next.js & AI Engineer)
  // Has 1 APPROVED Upwork verification, 1 PENDING Fiverr verification,
  // 1 VERIFIED project, and 1 PENDING project
  const elenaUser = await prisma.user.create({
    data: {
      email: "elena@vetted.dev",
      name: "Elena Rostova",
      passwordHash,
      role: "FREELANCER",
      freelancerProfile: {
        create: {
          username: "elena-rostova",
          headline: "Principal Full-Stack Next.js & AI Systems Engineer",
          bio: "8+ years shipping production TypeScript, Next.js, and PostgreSQL applications for Series A–B startups. Former Founding Engineer at FinPulse. Top Rated Plus on Upwork with 100% Job Success across $320k+ billed—now taking direct, zero-fee engagements.",
          skills: [
            "Next.js",
            "TypeScript",
            "PostgreSQL",
            "Prisma",
            "Tailwind CSS",
            "AI SDK",
            "System Architecture",
          ],
          hourlyRate: 125,
          availability: "AVAILABLE",
          introVideoUrl: "https://www.youtube.com/watch?v=M7lc1UVf-VE",
          avatarUrl: "https://i.pravatar.cc/256?img=47",
          bookingUrl: "https://cal.com/elena-rostova/intro-call",
          verifications: {
            create: [
              {
                platform: "UPWORK",
                profileUrl: "https://www.upwork.com/freelancers/~01elenaRostovaDev",
                verificationCode: "VERIFY-4829",
                status: "APPROVED",
                reviewedAt: new Date("2026-12-15T10:00:00Z"),
              },
              {
                platform: "FIVERR",
                profileUrl: "https://www.fiverr.com/elenarostova_ts",
                verificationCode: "VERIFY-7391",
                status: "PENDING",
              },
            ],
          },
          portfolioProjects: {
            create: [
              {
                title: "LedgerFlow — Real-Time Treasury & Reconciliation Engine",
                problem:
                  "A Series A fintech client spent 18+ hours weekly reconciling multi-currency Stripe and bank payouts manually across brittle spreadsheets.",
                solution:
                  "Architected an event-driven Next.js + PostgreSQL reconciliation engine with idempotent webhook ingestion, automated anomaly detection, and role-based audit trails.",
                outcome:
                  "Reduced weekly close time from 18 hours to 12 minutes and processed $42M+ in reconciled volume with zero ledger discrepancies.",
                liveUrl: "https://ledgerflow-demo.example.com",
                thumbnailUrl:
                  "https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=1200&q=80",
                proofUrl:
                  "https://www.loom.com/share/private-admin-walkthrough-ledgerflow-9912",
                verificationStatus: "VERIFIED",
                reviewedAt: new Date("2026-12-18T14:30:00Z"),
              },
              {
                title: "DocuPulse AI — Contract Clause Risk Analyzer",
                problem:
                  "Legal ops teams needed sub-minute redline summaries on vendor MSAs without leaking sensitive documents to third-party training pipelines.",
                solution:
                  "Built a streaming RAG pipeline with citations, clause diffing, and strict zero-retention enterprise LLM routing inside a crisp shadcn/ui workspace.",
                outcome:
                  "Cut first-pass MSA review time by 64% across 35 enterprise legal teams during the first quarter post-launch.",
                liveUrl: "https://docupulse-demo.example.com",
                thumbnailUrl:
                  "https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=1200&q=80",
                proofUrl:
                  "https://github.com/elena-rostova-private/docupulse-architecture-proof",
                verificationStatus: "PENDING",
              },
            ],
          },
        },
      },
    },
    include: { freelancerProfile: true },
  });

  // 3. Freelancer 2: Marcus Chen (Staff Product Designer & Design Systems Lead)
  // Has APPROVED Upwork + APPROVED Fiverr verifications,
  // 1 VERIFIED project, and 1 UNVERIFIED project
  const marcusUser = await prisma.user.create({
    data: {
      email: "marcus@vetted.dev",
      name: "Marcus Chen",
      passwordHash,
      role: "FREELANCER",
      freelancerProfile: {
        create: {
          username: "marcus-chen",
          headline: "Staff Product Designer & B2B SaaS Design Systems Lead",
          bio: "I partner directly with technical founders to turn complex developer tools, fintech workflows, and data platforms into calm, high-trust interfaces. 60+ shipped B2B products, Figma-to-Tailwind fluency.",
          skills: [
            "Product Design",
            "Design Systems",
            "Figma",
            "Tailwind CSS",
            "UX Research",
            "Prototyping",
          ],
          hourlyRate: 110,
          availability: "AVAILABLE",
          introVideoUrl: "https://www.loom.com/share/66a2b91e52e24d6f8b3c11d4a72f9c01",
          avatarUrl: "https://i.pravatar.cc/256?img=12",
          bookingUrl: "https://calendly.com/marcus-chen-design/30min",
          directContactEmail: "hello@marcuschen.design",
          verifications: {
            create: [
              {
                platform: "UPWORK",
                profileUrl: "https://www.upwork.com/freelancers/~01marcusChenDesign",
                verificationCode: "VERIFY-2048",
                status: "APPROVED",
                reviewedAt: new Date("2026-12-10T09:15:00Z"),
              },
              {
                platform: "FIVERR",
                profileUrl: "https://www.fiverr.com/marcuschen_ux",
                verificationCode: "VERIFY-9184",
                status: "APPROVED",
                reviewedAt: new Date("2026-12-12T16:45:00Z"),
              },
            ],
          },
          portfolioProjects: {
            create: [
              {
                title: "MetricStack — Unified Observability Design System",
                problem:
                  "Four acquired monitoring tools had fragmented UIs, causing a 31% trial drop-off during onboarding.",
                solution:
                  "Created a 90-component accessible Figma & React token system with dark/light parity and redesigned the query builder experience.",
                outcome:
                  "Increased self-serve activation by 41% and halved frontend UI engineering cycle times.",
                liveUrl: "https://metricstack-ui.example.com",
                thumbnailUrl:
                  "https://images.unsplash.com/photo-1507238691740-187a5b1d37b8?auto=format&fit=crop&w=1200&q=80",
                proofUrl:
                  "https://www.figma.com/file/private-proof-metricstack-tokens-8821",
                verificationStatus: "VERIFIED",
                reviewedAt: new Date("2026-12-14T11:20:00Z"),
              },
              {
                title: "ClearCart — One-Page B2B Wholesale Checkout",
                problem:
                  "Wholesale buyers struggled with net-terms invoicing and multi-warehouse shipping splits at checkout.",
                solution:
                  "Designed a streamlined progressive checkout supporting PO uploads, split shipments, and instant credit checks.",
                outcome:
                  "Lifted wholesale checkout conversion by 27% within 45 days of launch.",
                liveUrl: "https://clearcart-b2b.example.com",
                thumbnailUrl:
                  "https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?auto=format&fit=crop&w=1200&q=80",
                verificationStatus: "UNVERIFIED",
              },
            ],
          },
        },
      },
    },
    include: { freelancerProfile: true },
  });

  // 4. Freelancer 3: Priya Nair (Cloud Infrastructure & DevOps Architect)
  // Has 1 PENDING Upwork verification (great for testing default filter vs "Show All" toggle + Admin approval)
  // and 1 PENDING portfolio project
  const priyaUser = await prisma.user.create({
    data: {
      email: "priya@vetted.dev",
      name: "Priya Nair",
      passwordHash,
      role: "FREELANCER",
      freelancerProfile: {
        create: {
          username: "priya-nair",
          headline: "Cloud Infrastructure, Kubernetes & SOC2 DevOps Architect",
          bio: "Helping high-growth SaaS teams migrate off fragile PaaS setups onto production-hardened AWS/GCP Kubernetes clusters with automated CI/CD, OpenTelemetry, and SOC2 compliance.",
          skills: [
            "Kubernetes",
            "Terraform",
            "AWS",
            "Docker",
            "PostgreSQL",
            "CI/CD",
            "SOC2",
          ],
          hourlyRate: 145,
          availability: "BOOKED",
          introVideoUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
          verifications: {
            create: [
              {
                platform: "UPWORK",
                profileUrl: "https://www.upwork.com/freelancers/~01priyaNairCloud",
                verificationCode: "VERIFY-5510",
                status: "PENDING",
              },
            ],
          },
          portfolioProjects: {
            create: [
              {
                title: "Zero-Downtime Multi-Region Postgres & EKS Migration",
                problem:
                  "Healthcare SaaS faced $28k/mo PaaS bills and recurring 15-minute deploy outages blocking enterprise SLAs.",
                solution:
                  "Provisioned multi-AZ EKS via Terraform, logical replication cutover for 1.8TB PostgreSQL, and ArgoCD canary rollouts.",
                outcome:
                  "Cut monthly cloud spend by 52% ($14.5k/mo saved) and achieved 99.99% uptime through SOC2 Type II audit.",
                liveUrl: "https://medcore-status.example.com",
                thumbnailUrl:
                  "https://images.unsplash.com/photo-1558494949-ef010cbdcc31?auto=format&fit=crop&w=1200&q=80",
                proofUrl:
                  "https://www.loom.com/share/private-terraform-eks-cutover-proof-4401",
                verificationStatus: "PENDING",
              },
            ],
          },
        },
      },
    },
    include: { freelancerProfile: true },
  });

  // 5. Client User: Alex Rivera (Acme Labs)
  const alexClient = await prisma.user.create({
    data: {
      email: "alex@acme.io",
      name: "Alex Rivera",
      passwordHash,
      role: "CLIENT",
      clientProfile: {
        create: {
          companyName: "Acme Labs Inc.",
          websiteUrl: "https://acmelabs.example.com",
          linkedinUrl: "https://www.linkedin.com/in/alex-rivera-acmelabs",
        },
      },
    },
    include: { clientProfile: true },
  });

  // 6. Seed Sample Inquiries
  if (
    alexClient.clientProfile &&
    elenaUser.freelancerProfile &&
    marcusUser.freelancerProfile &&
    priyaUser.freelancerProfile
  ) {
    await prisma.inquiry.createMany({
      data: [
        {
          clientId: alexClient.clientProfile.id,
          freelancerId: elenaUser.freelancerProfile.id,
          budgetRange: "$10,000 – $25,000",
          timeline: "4–6 weeks (Immediate start)",
          scope:
            "We are launching an enterprise analytics portal on Next.js App Router + PostgreSQL and need a principal engineer to architect multi-tenant RBAC, usage metering, and reporting dashboards.",
          status: "NEW",
          createdAt: new Date("2026-12-30T15:00:00Z"),
        },
        {
          clientId: alexClient.clientProfile.id,
          freelancerId: marcusUser.freelancerProfile.id,
          budgetRange: "$5,000 – $10,000",
          timeline: "2–3 weeks",
          scope:
            "Looking for a design systems audit and dark-mode token overhaul across our core B2B analytics dashboard in Figma.",
          status: "ACCEPTED",
          freelancerNote:
            "Excited about the Acme Labs analytics audit! Grab a 30-min kickoff slot on my Calendly or email over read-only Figma access ahead of our call.",
          respondedAt: new Date("2026-12-29T18:30:00Z"),
          createdAt: new Date("2026-12-29T12:00:00Z"),
        },
        {
          clientId: alexClient.clientProfile.id,
          freelancerId: priyaUser.freelancerProfile.id,
          budgetRange: "$2,500 – $5,000",
          timeline: "Immediate (Within 1 week)",
          scope:
            "Need an urgent SOC2 Kubernetes cluster readiness review before our Q1 enterprise security audit.",
          status: "DECLINED",
          respondedAt: new Date("2026-12-28T11:00:00Z"),
          createdAt: new Date("2026-12-28T09:00:00Z"),
        },
      ],
    });
  }

  console.log(`✅ Seeded Admin (${admin.email}), 3 Freelancers, 1 Client, Verifications, Projects, and Inquiries.`);
}

main()
  .catch((e) => {
    console.error("❌ Seed failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
