"use client";

import { Dialog, DialogClose, DialogContent, DialogHeader } from "@/components/ui/dialog";
import Image from "next/image";

export default function ImagePreviewModal({
  open,
  onOpenChange,
  src
}: {
  open: boolean;
  onOpenChange?: (isOpen: boolean) => any;
  src: string;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogClose />
        </DialogHeader>
        <div className="relative">
          <Image src={src} fill alt="image preview" />
        </div>
      </DialogContent>
    </Dialog>
  );
}
