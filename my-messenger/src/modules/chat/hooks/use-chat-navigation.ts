"use client";

import { useRouter } from "next/navigation";
import { useCallback } from "react";

export function useChatNavigation() {
  const router = useRouter();

  const goBack = useCallback(() => router.back(), [router]);
  const goHome = useCallback(() => router.replace("/"), [router]);

  return { goBack, goHome };
}
