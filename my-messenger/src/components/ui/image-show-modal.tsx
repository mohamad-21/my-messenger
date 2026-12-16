"use client";

import Image from "next/image";
import { Dialog, DialogContent, DialogOverlay } from "./dialog";

type Props = {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => any;
  src: string;
  alt?: string;
};

export default function ImageShowModal({
  isOpen,
  onOpenChange,
  src,
  alt,
}: Props) {
  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogOverlay>

        <DialogContent showCloseButton={false} className="bg-transparent min-h-screen min-w-screen" onClick={() => onOpenChange(false)}>
          <Image
            src={src}
            objectFit="contain"
            fill
            className="p-8"
            alt={alt || "Image preview"}
          />
        </DialogContent>
      </DialogOverlay>
    </Dialog>
  );
}
