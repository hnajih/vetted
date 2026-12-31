"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BadgeCheck, FolderKanban, Inbox, UserCog } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function FreelancerDashboardNav({
  newInquiries,
  verifiedCount,
}: {
  newInquiries: number;
  verifiedCount: number;
}) {
  const pathname = usePathname();

  const items = [
    {
      href: "/dashboard/freelancer",
      label: "Profile",
      icon: UserCog,
      active: pathname === "/dashboard/freelancer",
      badge: null,
    },
    {
      href: "/dashboard/freelancer/inquiries",
      label: "Inquiries",
      icon: Inbox,
      active: pathname.startsWith("/dashboard/freelancer/inquiries"),
      badge:
        newInquiries > 0 ? (
          <span className="ml-1 rounded-full bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700 dark:text-emerald-300">
            {newInquiries} new
          </span>
        ) : null,
    },
    {
      href: "/dashboard/freelancer/portfolio",
      label: "Portfolio & Proof Verification",
      icon: FolderKanban,
      active: pathname.startsWith("/dashboard/freelancer/portfolio"),
      badge: null,
    },
    {
      href: "/dashboard/freelancer/verify",
      label: "Bio-Code Verification",
      icon: BadgeCheck,
      active: pathname.startsWith("/dashboard/freelancer/verify"),
      badge: (
        <span className="ml-1 rounded-full bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
          {verifiedCount} verified
        </span>
      ),
    },
  ];

  return (
    <nav className="mb-8 flex flex-wrap items-center gap-2">
      {items.map((item) => {
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              buttonVariants({
                variant: item.active ? "secondary" : "outline",
                size: "sm",
              }),
              "gap-1.5",
              item.active && "border-border font-semibold text-foreground shadow-2xs"
            )}
            aria-current={item.active ? "page" : undefined}
          >
            <Icon className="size-4" />
            <span>{item.label}</span>
            {item.badge}
          </Link>
        );
      })}
    </nav>
  );
}
