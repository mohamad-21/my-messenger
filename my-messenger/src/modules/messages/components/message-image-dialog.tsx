"use client";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import ProfileImage from "@/modules/profile/components/profile-image";
import { useChatStore } from "@/store/chat-store";
import { XIcon } from "lucide-react";
import Image from "next/image";

export default function MessageImageDialog() {
  const preview = useChatStore((state) => state.imagePreview);
  const close = useChatStore((state) => state.closeImagePreview);

  const date = preview
    ? new Intl.DateTimeFormat("en-us", {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date(preview.createdAt))
    : "";

  return (
    <Dialog
      open={preview !== null}
      onOpenChange={(open) => {
        if (!open) close();
      }}
    >
      {preview && (
        <DialogContent
          className="min-w-screen h-screen max-h-screen rounded-none border-0 bg-background/40 p-0 gap-0"
          onClick={close}
          showCloseButton={false}
        >
          <img
            src={preview.src}
            alt={`Image sent by ${preview.senderName}`}
            className="object-contain w-screen h-screen"
          />
        </DialogContent>
      )}
    </Dialog>
  );
}
