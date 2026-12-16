import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "cn";
import Image from "next/image";

export default function ProfileImage({
  src,
  onClick,
  size = "default",
  className,
  title,
  isUpdating,
  showOnline
}: {
  src?: string;
  onClick?: () => any;
  size?: "default" | "2xs" | "xs" | "sm" | "md" | "lg" | "xl";
  title: string;
  className?: string;
  isUpdating?: boolean;
  showOnline?: boolean;
}) {
  const sizes = {
    default: "size-16",
    "2xs": "size-9",
    xs: "size-11",
    sm: "size-12",
    md: "size-16",
    lg: "size-24",
    xl: "size-32",
  };

  return (
    <Button
      variant="ghost"
      size="icon"
      className={cn(
        "relative border rounded-full  aspect-square border-zinc-800",
        sizes[size],
        className,
      )}
      onClick={onClick}
      disabled={isUpdating}
    >
      <Avatar
        className={cn(
          "w-full h-full relative rounded-full flex items-center justify-center overflow-hidden",
          !src && "bg-indigo-500",
        )}
      >
        {src ? (
          <Image src={src} fill alt={title} />
        ) : (
          <p
            className={cn(
              "text-white",
              ["lg", "md"].includes(size) ? "text-2xl" : size === "xl" ? "text-3xl" : size === "2xs" ? "text-base" : "text-lg",
            )}
          >
            {title?.[0]?.toUpperCase() ?? ""}
          </p>
        )}
      </Avatar>
      {!!showOnline && <Badge className="absolute bottom-0 right-0 size-3 p-0 border border-muted" />}
    </Button>
  );
}
