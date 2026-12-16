"use client";

import { useIntersectionObserver } from "@/hooks/use-intersection-observer";
import React, { useEffect } from "react";
import { Spinner } from "./spinner";
import { Button } from "./button";

type Props = {
  isManual?: boolean;
  hasNextPage: boolean;
  isFetchingNextPage: boolean;
  fetchNextPage: () => void;
};

export default function InfiniteScroll({
  isManual,
  hasNextPage,
  isFetchingNextPage,
  fetchNextPage,
}: Props) {
  const observerOptions = React.useMemo(() => ({ threshold: 1 }), []);
  const { targetRef, isIntersecting } =
    useIntersectionObserver(observerOptions);

  useEffect(() => {
    if (isIntersecting && hasNextPage && !isFetchingNextPage && !isManual) {
      fetchNextPage();
    }
  }, [hasNextPage, isFetchingNextPage, fetchNextPage, isIntersecting]);

  return (
    <div className="pt-4 pb-10 flex flex-col items-center">
      <div ref={targetRef}>
        {hasNextPage && (isManual ? (
          <Button
            variant="outline"
            size="sm"
            disabled={isFetchingNextPage}
            onClick={fetchNextPage}
          >
            {isFetchingNextPage && <Spinner />}
            {isFetchingNextPage ? "Loading..." : "Load More"}
          </Button>
        ) : isFetchingNextPage ? "Loading..." : null)}
      </div>
    </div>
  );
}
