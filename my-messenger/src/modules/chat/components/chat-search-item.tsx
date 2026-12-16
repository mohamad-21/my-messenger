"use client";

import ProfileImage from "@/modules/profile/components/profile-image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { type SearchChatItem } from "../types";
import { cn } from "cn";
import { Button } from "@/components/ui/button";

export default function ChatSearchItem({ chat }: { chat: SearchChatItem }) {
  const pathname = usePathname();

  const href = `/${chat.link}`;

  return (
    <Button render={<Link href={href} />}
      variant={pathname === href ? "secondary" : "ghost"}
      className={cn(
        "flex items-center gap-3 justify-start w-full pl-2.5 py-1.5 h-auto",
      )}
      nativeButton={false}
      size="lg"
    >
      <ProfileImage src={chat.image?.url} size="sm" title={chat.title} />
      <div className="grid gap-1 w-full">
        <h3 className="text-base font-medium truncate">{chat.title}</h3>
        {chat.username && (
          <p className="text-sm text-primary truncate">@{chat.username}</p>
        )}
      </div>
    </Button>
  );
}
