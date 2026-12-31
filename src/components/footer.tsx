import Link from "next/link";
import { ShieldCheck } from "lucide-react";

export function Footer() {
  return (
    <footer className="border-t border-border/60 bg-muted/20">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 py-8 text-xs text-muted-foreground sm:flex-row sm:px-6">
        <div className="flex items-center gap-2">
          <ShieldCheck className="size-4 text-foreground" />
          <span className="font-medium text-foreground">Vetted</span>
          <span>— Independent proof-backed talent directory. Zero platform fees.</span>
        </div>
        <div className="flex items-center gap-5">
          <Link href="/explore" className="hover:text-foreground">
            Directory
          </Link>
          <Link href="/signup" className="hover:text-foreground">
            Get Verified
          </Link>
          <Link href="/login" className="hover:text-foreground">
            Sign in
          </Link>
        </div>
      </div>
    </footer>
  );
}
