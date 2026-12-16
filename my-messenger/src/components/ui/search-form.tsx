"use client";

import { SearchIcon } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { SyntheticEvent, useState, useTransition } from "react";
import { Spinner } from "./spinner";

export default function SearchForm() {
  const searchParams = useSearchParams();
  const [searchTerm, setSearchTerm] = useState(
    decodeURIComponent(searchParams.get("search") || ""),
  );
  const [isPending, startTransition] = useTransition();
  const router = useRouter();
  const pathname = usePathname();

  function onSubmit(e: SyntheticEvent<HTMLFormElement>) {
    e.preventDefault();

    const params = new URLSearchParams(searchParams);

    startTransition(() => {
      if (
        (!searchParams.has("search") || !searchParams.get("search")) &&
        searchTerm.trim() === ""
      )
        return;

      if (searchTerm.trim() === "") {
        params.delete("search");
        router.replace(pathname);
        return;
      }

      params.set("search", searchTerm);
      router.push(`?${params.toString()}`);
    });
  }

  return (
    <div className="bg-background py-2.5 px-3 rounded-full w-full">
      <form
        className="flex items-center gap-2 justify-between"
        onSubmit={onSubmit}
      >
        {isPending ? (
          <Spinner />
        ) : (
          <SearchIcon className="size-5 text-muted-foreground" />
        )}
        <input
          value={searchTerm}
          onChange={e => setSearchTerm(e.target.value)}
          placeholder="Search"
          className="w-full border-none outline-none"
        />
      </form>
    </div>
  );
}
