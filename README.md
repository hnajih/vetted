# Vetted — Zero-Fee Freelancer Directory & Direct-Hiring MVP

A vetted, zero-fee independent talent directory built with **Next.js (App Router, TypeScript)**, **PostgreSQL + Prisma ORM**, **Tailwind CSS + shadcn/ui** (with dark/light mode), and **Auth.js v5** (Email/Password + Google OAuth with `FREELANCER`, `CLIENT`, and `ADMIN` RBAC).

## Quick Start

1. **Start PostgreSQL 16 (Docker Compose):**
   ```bash
   docker compose up -d
   ```
2. **Sync Prisma Schema & Seed Sample Data:**
   > **Upgrading an existing database with `REPLIED` inquiries:** Run this one-off rename before `db push`:
   > ```bash
   > printf 'ALTER TYPE "InquiryStatus" RENAME VALUE '\''REPLIED'\'' TO '\''ACCEPTED'\'';\n' | npx prisma db execute --stdin --schema prisma/schema.prisma
   > ```
   ```bash
   npx prisma db push
   npx prisma db seed
   ```
3. **Run Development Server:**
   ```bash
   npm run dev
   ```

## Seeded Test Accounts (Password: `Password123!`)

| Role | Email | Notes |
| --- | --- | --- |
| **Admin** | `admin@vetted.dev` | Accesses `/admin` platform & portfolio verification queues |
| **Freelancer** | `elena@vetted.dev` | `@elena-rostova` — 1 Approved Upwork + 1 Pending Fiverr, 1 Verified + 1 Pending project |
| **Freelancer** | `marcus@vetted.dev` | `@marcus-chen` — Approved Upwork + Fiverr, 1 Verified + 1 Unverified project |
| **Freelancer** | `priya@vetted.dev` | `@priya-nair` — Pending Upwork + Pending project (appears on `/explore` when "Include unverified" toggle is on, or once approved in `/admin`) |
| **Client** | `alex@acme.io` | Onboarded Client (`Acme Labs Inc.`) with website & LinkedIn URLs and sample sent inquiries |
