"use client";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import SearchForm from "@/components/ui/search-form";
import { joinFullName } from "@/lib/utils";
import { signOut } from "@/modules/auth/actions";
import { CurrentUser } from "@/modules/user/types";
import { BookmarkIcon, LogOutIcon, MenuIcon, MoonIcon, SunIcon } from "lucide-react";
import { useTheme } from "next-themes";
import { useRouter } from "next/navigation";

export default function TopHeader({ user }: { user: CurrentUser }) {
  const { profile } = user;

  const { resolvedTheme, setTheme } = useTheme();

  const router = useRouter();

  return (
    <header className="flex items-center gap-2 w-full">
      <DropdownMenu>
        <DropdownMenuTrigger render={
          <Button
            variant="ghost"
            size="icon"
            className="shrink-0"
          />}>
          <MenuIcon className="size-5" />
        </DropdownMenuTrigger>
        <DropdownMenuContent className="w-50">
          <DropdownMenuItem className="gap-4" onClick={() => router.push("/profile")}>
            <Avatar size="sm">
              {profile.images.length > 0 ? (
                <AvatarImage src={profile.images[0].imageUrl} alt={profile.firstname} />
              ) : <AvatarFallback>{profile.firstname?.[0]?.toUpperCase() ?? ""}</AvatarFallback>}
            </Avatar>
            <span>{joinFullName(profile.firstname, profile.lastname)}</span>
          </DropdownMenuItem>
          <DropdownMenuItem className="gap-4" onClick={() => router.push(user.username ? `/@${user.username}` : user.id)}>
            <BookmarkIcon className="size-5" />
            Saved messages
          </DropdownMenuItem>
          <DropdownMenuItem className="gap-4" onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}>
            {resolvedTheme === "dark" ? <SunIcon className="size-5" /> : <MoonIcon className="size-5" />}
            {resolvedTheme === "dark" ? "Enable light" : "Enable dark"}
          </DropdownMenuItem>
          <DropdownMenuItem className="gap-4" onClick={signOut}>
            <LogOutIcon className="size-5" />
            Sign out
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <SearchForm />
    </header>
  );
}
