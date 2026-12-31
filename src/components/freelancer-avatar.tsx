import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  return parts
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

export function FreelancerAvatar({
  src,
  name,
  className,
  fallbackClassName,
}: {
  src?: string | null;
  name: string;
  className?: string;
  fallbackClassName?: string;
}) {
  const trimmedSrc = src?.trim() || undefined;
  const initials = getInitials(name);

  return (
    <Avatar className={cn("size-11 shrink-0", className)}>
      {trimmedSrc && <AvatarImage src={trimmedSrc} alt={name} />}
      <AvatarFallback
        className={cn(
          "font-sans text-sm font-semibold text-foreground",
          fallbackClassName
        )}
      >
        {initials}
      </AvatarFallback>
    </Avatar>
  );
}
