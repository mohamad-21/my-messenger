"use client";

import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "cn";
import { useCallback, useState } from "react";

interface MessageImageProps {
  src: string;
  onClick?: () => void;
}

const loadedSources = new Set<string>();

export default function MessageImage({
  src,
  onClick
}: MessageImageProps) {
  const [status, setStatus] = useState<"loading" | "loaded">(() =>
    loadedSources.has(src) ? "loaded" : "loading"
  );

  const markLoaded = useCallback(() => {
    loadedSources.add(src);
    setStatus("loaded");
  }, [src]);

  const imageRef = useCallback(
    (node: HTMLImageElement | null) => {
      if (node?.complete && node.naturalWidth > 0) markLoaded();
    },
    [markLoaded]
  );

  return (
    <div className="relative overflow-hidden">
      {status === "loading" && (
        <Skeleton className="aspect-3/4 rounded-none md:w-100 max-[930px]:w-72!" />
      )}
      <button
        onClick={onClick}
        disabled={status !== "loaded"}
        className={cn(
          "block",
          status === "loading" && "absolute inset-0 opacity-0"
        )}
      >
        <img
          ref={imageRef}
          src={src}
          alt="Attachment"
          loading="lazy"
          className="max-h-125 w-full object-cover"
          onLoad={markLoaded}
          onError={markLoaded}
        />
      </button>
    </div>
  );
}
