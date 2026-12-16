"use client";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import ImageShowModal from "@/components/ui/image-show-modal";
import { Spinner } from "@/components/ui/spinner";
import { toast } from "@/components/ui/toast";
import { joinFullName } from "@/lib/utils";
import { changeChatNotification } from "@/modules/chat/actions";
import { GroupChatInfo, PrivateChatInfo } from "@/modules/chat/types";
import { UserDetails } from "@/modules/user/types";
import { cn } from "cn";
import {
  AtSignIcon,
  BellIcon,
  BellOffIcon,
  LockIcon,
  MessageSquareTextIcon,
  UserPlusIcon
} from "lucide-react";
import moment from "moment";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, useTransition } from "react";
import ProfileImage from "./profile-image";
import { ScrollArea } from "@/components/ui/scroll-area";

export default function ShowProfileInfoModal({
  chatInfo,
  user,
  onOpenChange,
  isMuted,
  onNotifUpdate
}: {
  chatInfo: PrivateChatInfo | GroupChatInfo;
  user: UserDetails;
  onOpenChange?: (isOpen: boolean) => any;
  isMuted?: boolean;
  onNotifUpdate: () => any;
}) {
  const { profile } = user!;
  const profileImage = profile.images[0]?.imageUrl;
  const [openImageModal, setOpenImageModal] = useState(false);
  const pathname = usePathname();
  const [isChangingNotif, startTransition] = useTransition();

  function onChangeNotif() {
    startTransition(async () => {
      await changeChatNotification(chatInfo.chat.id!, !isMuted);
      onNotifUpdate();
    });
  }

  return (
    <>
      <Dialog defaultOpen onOpenChange={onOpenChange}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>User Info</DialogTitle>
          </DialogHeader>
          <div className="flex flex-col gap-6 max-h-124 overflow-auto no-scrollbar">
            <div className="flex flex-col items-center gap-3">
              <ProfileImage
                src={profileImage}
                title={profile.firstname}
                size="xl"
                onClick={() => {
                  if (profileImage) setOpenImageModal(true);
                }}
              />

              <div className="text-center">
                <h2 className="text-xl text-medium text-foreground">
                  {joinFullName(profile.firstname, profile.lastname)}
                </h2>

                <p
                  className={cn(
                    "text-sm",
                    profile.isOnline ? "text-sky-300" : "text-muted-foreground",
                  )}
                >
                  {profile.isOnline
                    ? "online"
                    : `last seen ${profile.lastSeenAt ? moment(profile.lastSeenAt).fromNow() : "recently"} `}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-center gap-3">
              <Button
                variant="outline"
                className="flex-col gap-0 rounded-sm h-auto py-1.5 text-foreground"
                render={<Link href={user.username ? `/@${user.username}` : `/${user.id}`} />}
                onClick={e => {
                  if (pathname === `/@${user.username}` || pathname === `/${user.id}`) {
                    e.preventDefault();
                  }
                  onOpenChange?.(false);
                }}
                nativeButton={false}
              >
                <MessageSquareTextIcon className="size-5" />
                Message
              </Button>
              {chatInfo.chat.id && (
                <Button
                  variant="outline"
                  className="flex-col text-foreground gap-0 py-1.5 rounded-sm h-auto w-20"
                  onClick={onChangeNotif}
                  disabled={isChangingNotif}
                >
                  {isChangingNotif ? <Spinner className="size-5" /> : (
                    <>
                      {isMuted ? <><BellOffIcon className="size-5 fill-foreground" /> Unmute</> : <><BellIcon className="size-5 fill-foreground" /> Mute</>}
                    </>
                  )}
                </Button>
              )}
            </div>

            <div className="flex flex-col gap-3">
              {user.profile.biography && (
                <div className="flex flex-col gap-1">
                  <p>{user.profile.biography}</p>
                  <p className="text-muted-foreground text-sm">Bio</p>
                </div>
              )}
              {user.username && (
                <Button variant="outline" className="justify-start gap-4 py-7 pl-3 w-full" size="lg" onClick={() => {
                  navigator.clipboard.writeText(`@${user.username}`);
                  toast.add({ title: "username copied." });
                }}>
                  <div className="py-1 px-1.5 rounded-2xl bg-primary flex items-center justify-center">
                    <AtSignIcon className="size-5" />
                  </div>
                  <div className="flex flex-col text-left justify-center">
                    <p className="leading-5">{user.username}</p>
                    <p className="text-muted-foreground text-sm">Username</p>
                  </div>
                </Button>
              )}
              <Button variant="outline" className="justify-start gap-4 py-7 pl-3 w-full" size="lg" onClick={() => toast.add({ title: "this action is not available yet" })}>
                <div className="py-1 px-1.5 rounded-2xl bg-primary flex items-center justify-center">
                  <UserPlusIcon className="size-5 fill-white" />
                </div>
                Add contact
              </Button>
              <Button variant="destructive" className="justify-start gap-4 py-7 pl-3 w-full" size="lg" onClick={() => toast.add({ title: "this action is not available yet" })}>
                <div className="py-1 px-1.5 rounded-2xl bg-destructive flex items-center justify-center">
                  <LockIcon className="size-5 fill-white" />
                </div>
                Block user
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
      <ImageShowModal isOpen={openImageModal} onOpenChange={() => setOpenImageModal(false)} src={profileImage} />
    </>
  );
}
