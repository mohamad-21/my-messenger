"use client";

import { Avatar, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Sidebar, SidebarContent, SidebarFooter, SidebarGroup, SidebarGroupContent, SidebarHeader, SidebarMenu, SidebarMenuButton, SidebarMenuItem, useSidebar } from "@/components/ui/sidebar";
import { getCurrentUser } from "@/modules/auth/api";
import { CurrentUser } from "@/modules/user/types";
import { useQuery } from "@tanstack/react-query";
import {
  BookmarkIcon,
  LucideIcon,
  MegaphoneIcon,
  MoonIcon,
  SettingsIcon,
  SunIcon,
  User2Icon,
  UsersRoundIcon
} from "lucide-react";
import { useTheme } from "next-themes";
import { useEffect, useState } from "react";

type NavLink = {
  icon: LucideIcon;
  title: string;
  href?: string | "saved";
};

const navLinks: NavLink[] = [
  {
    icon: User2Icon,
    title: "My Profile",
    href: "/profile",
  },
  {
    icon: UsersRoundIcon,
    title: "New Group",
  },
  {
    icon: MegaphoneIcon,
    title: "New Channel",
  },
  {
    icon: BookmarkIcon,
    title: "Saved Messages",
    href: "saved",
  },
  {
    icon: SettingsIcon,
    title: "Settings",
  },
];

export default function MainSidebar({
  user: initialUser,
}: {
  user: CurrentUser;
}) {
  const { data: user } = useQuery({
    queryKey: ["current-user"],
    queryFn: getCurrentUser,
    initialData: initialUser,
  });

  const {
    profile: { firstname, images },
  } = user;

  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const { state } = useSidebar();

  const savedChatHref = `/${user.username ? `@${user.username}` : user.id}`;

  useEffect(() => {
    setMounted(true);
  }, []);

  return (
    <Sidebar collapsible="icon">
      <SidebarContent className="pt-3.5">
        <SidebarHeader className="items-center">
          <Avatar size={state === "expanded" ? "lg" : "sm"}>
            <AvatarImage src={images[0].imageUrl} alt={firstname} />
          </Avatar>
        </SidebarHeader>
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu>
              {navLinks.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton
                    className="gap-4"
                  >
                    <item.icon />
                    <span>{item.title}</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter>
        <SidebarMenu>
          <SidebarMenuItem className="max-w-max mx-auto">
            <SidebarMenuButton onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}>
              {mounted && (
                <>
                  {resolvedTheme === "dark" ? <SunIcon className="size-5" /> : <MoonIcon className="size-5" />}
                </>
              )}
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}
